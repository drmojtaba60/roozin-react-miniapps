using Madar.Domain;
using Madar.Application;
using Microsoft.Data.Sqlite;
using System.Text.Json;
namespace Madar.Infrastructure;

public sealed class SqliteTeams(string file) : ITeamStore
{
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        db.Open(); return db;
    }
    public void Initialize(bool demo = false)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT count(*) FROM sqlite_master WHERE type='table' AND name='Projects'";
        var first = (long)cmd.ExecuteScalar()! == 0;
        cmd.CommandText = """
 CREATE TABLE IF NOT EXISTS Projects(
 Id INTEGER PRIMARY KEY AUTOINCREMENT, Owner INTEGER NOT NULL, Name TEXT NOT NULL,
 Version INTEGER NOT NULL DEFAULT 1, Members TEXT NOT NULL, Tasks TEXT NOT NULL DEFAULT '[]');
 """;
        cmd.ExecuteNonQuery();
        if (!demo || !first) return;
        cmd.CommandText = "SELECT Id FROM Members WHERE Email='member2@example.test'";
        if (cmd.ExecuteScalar() is not long owner) return;
        var p = Load(Create(owner, "طراحی تجربهٔ خرید"));
        cmd.CommandText = "SELECT Id FROM Members WHERE Email='member1@example.test'";
        if (cmd.ExecuteScalar() is long user)
        {
            p.Members.Add(user);
            var today = DateOnly.FromDateTime(DateTime.Today);
            p.Save(null, new("طراحی کارت محصول", "بررسی حالت موبایل و دسکتاپ", "high", today.AddDays(2), user, "todo"));
            p.Save(null, new("آزمون سبد خرید", "بررسی تعداد و حذف محصول", "normal", today, user, "doing"));
            p.Save(null, new("بازبینی مسیر پرداخت", "", "high", today.AddDays(3), owner, "review"));
            p.Save(null, new("تدوین راهنمای رنگ", "", "low", today, owner, "done"));
            Commit(p);
        }
    }
    static TeamProject Read(SqliteDataReader r) => new(r.GetInt64(0), r.GetInt64(1), r.GetString(2), r.GetInt32(3), JsonSerializer.Deserialize<List<long>>(r.GetString(4))!, JsonSerializer.Deserialize<List<WorkItem>>(r.GetString(5))!);
    const string Select = "SELECT Id,Owner,Name,Version,Members,Tasks FROM Projects ";
    public TeamProject Load(long id)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        cmd.CommandText = Select + "WHERE Id=$id"; cmd.Parameters.AddWithValue("$id", id);
        using var r = cmd.ExecuteReader(); return r.Read() ? Read(r) : throw new KeyNotFoundException();
    }
    public List<TeamProject> Visible(long actor, bool admin)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        cmd.CommandText = Select + "WHERE $admin OR EXISTS(SELECT 1 FROM json_each(Projects.Members) WHERE value=$actor) ORDER BY Id DESC";
        cmd.Parameters.AddWithValue("$admin", admin); cmd.Parameters.AddWithValue("$actor", actor);
        using var r = cmd.ExecuteReader(); List<TeamProject> rows = []; while (r.Read()) rows.Add(Read(r)); return rows;
    }
    public long Create(long actor, string name)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        cmd.CommandText = "INSERT INTO Projects(Owner,Name,Members) VALUES($actor,$name,json_array($actor)) RETURNING Id";
        cmd.Parameters.AddWithValue("$actor", actor); cmd.Parameters.AddWithValue("$name", name);
        return (long)cmd.ExecuteScalar()!;
    }
    static void Change(SqliteTransaction tx, TeamProject p, bool delete = false)
    {
        using var cmd = tx.Connection!.CreateCommand(); cmd.Transaction = tx;
        cmd.CommandText = (delete ? "DELETE FROM Projects" : "UPDATE Projects SET Members=$members,Tasks=$tasks,Name=$name,Version=Version+1") + " WHERE Id=$id AND Version=$version";
        cmd.Parameters.AddWithValue("$id", p.Id); cmd.Parameters.AddWithValue("$version", p.Version);
        if (!delete)
        {
            cmd.Parameters.AddWithValue("$members", JsonSerializer.Serialize(p.Members));
            cmd.Parameters.AddWithValue("$tasks", JsonSerializer.Serialize(p.Tasks));
            cmd.Parameters.AddWithValue("$name", p.Name);
        }
        if (cmd.ExecuteNonQuery() != 1) throw new TeamConflict();
    }
    public void Commit(TeamProject project, TeamProject? destination = null)
    {
        using var db = Open(); using var tx = db.BeginTransaction();
        Change(tx, project); if (destination != null) Change(tx, destination); tx.Commit();
    }
    public void Delete(TeamProject project)
    {
        using var db = Open(); using var tx = db.BeginTransaction(); Change(tx, project, true); tx.Commit();
    }
}
