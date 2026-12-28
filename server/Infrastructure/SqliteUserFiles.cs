using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;
namespace Madar.Infrastructure;

public sealed class SqliteUserFiles(string file) : IUserFiles
{
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        db.Open();
        return db;
    }
    public void Initialize()
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            CREATE TABLE IF NOT EXISTS UserFiles(
              Owner INTEGER NOT NULL, Id TEXT NOT NULL, Name TEXT NOT NULL,
              Created INTEGER NOT NULL, Content BLOB NOT NULL, PRIMARY KEY(Owner,Id));
            """;
        cmd.ExecuteNonQuery();
    }
    static SqliteCommand Command(SqliteConnection db, long owner, Guid? id = null)
    {
        var cmd = db.CreateCommand();
        cmd.Parameters.AddWithValue("$owner", owner);
        if (id.HasValue) cmd.Parameters.AddWithValue("$id", id.Value.ToString());
        return cmd;
    }
    public List<StoredFile> List(long owner)
    {
        using var db = Open();
        using var cmd = Command(db, owner);
        cmd.CommandText = "SELECT Id,Name,length(Content),Created FROM UserFiles WHERE Owner=$owner ORDER BY Created DESC";
        using var rows = cmd.ExecuteReader();
        var result = new List<StoredFile>();
        while (rows.Read()) result.Add(new(rows.GetGuid(0), rows.GetString(1), rows.GetInt64(2), DateTimeOffset.FromUnixTimeMilliseconds(rows.GetInt64(3))));
        return result;
    }
    public StoredFile Save(long owner, Guid id, string name, byte[] bytes)
    {
        FileRules.Check(id, name, bytes.Length);
        using var db = Open();
        using var tx = db.BeginTransaction();
        using var cmd = Command(db, owner, id);
        cmd.Transaction = tx;
        cmd.Parameters.AddWithValue("$name", name);
        cmd.Parameters.AddWithValue("$bytes", bytes);
        cmd.CommandText = "SELECT CASE WHEN Name=$name AND Content=$bytes THEN Created ELSE -1 END FROM UserFiles WHERE Owner=$owner AND Id=$id";
        if (cmd.ExecuteScalar() is long previous)
        {
            if (previous < 0) throw new InvalidInput("شناسه فایل تکراری است.");
            return new(id, name, bytes.Length, DateTimeOffset.FromUnixTimeMilliseconds(previous));
        }
        cmd.CommandText = "SELECT coalesce(sum(length(Content)),0) FROM UserFiles WHERE Owner=$owner";
        if ((long)cmd.ExecuteScalar()! + bytes.Length > FileRules.Quota) throw new InvalidInput("فضای حساب پر است. ابتدا یک فایل را حذف کنید.");
        var now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        cmd.Parameters.AddWithValue("$now", now);
        cmd.CommandText = "INSERT INTO UserFiles(Owner,Id,Name,Created,Content) VALUES($owner,$id,$name,$now,$bytes)";
        cmd.ExecuteNonQuery();
        tx.Commit();
        return new(id, name, bytes.Length, DateTimeOffset.FromUnixTimeMilliseconds(now));
    }
    public (string Name, byte[] Bytes) Read(long owner, Guid id)
    {
        using var db = Open();
        using var cmd = Command(db, owner, id);
        cmd.CommandText = "SELECT Name,Content FROM UserFiles WHERE Owner=$owner AND Id=$id";
        using var row = cmd.ExecuteReader();
        if (!row.Read()) throw new KeyNotFoundException();
        return (row.GetString(0), (byte[])row[1]);
    }
    public void Delete(long owner, Guid id)
    {
        using var db = Open();
        using var cmd = Command(db, owner, id);
        cmd.CommandText = "DELETE FROM UserFiles WHERE Owner=$owner AND Id=$id";
        if (cmd.ExecuteNonQuery() != 1) throw new KeyNotFoundException();
    }
}
