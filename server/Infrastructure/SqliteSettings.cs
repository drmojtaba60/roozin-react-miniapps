using Madar.Application;
using Microsoft.Data.Sqlite;
using System.Text.Json;

namespace Madar.Infrastructure;

public sealed class SqliteSettings(string file, Func<string, string> protect, Func<string, string> unprotect) : ISettingsStore
{
    private SqliteConnection Open()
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
            CREATE TABLE IF NOT EXISTS RuntimeSettings(
                Id INTEGER PRIMARY KEY CHECK(Id=1), Version INTEGER NOT NULL,
                Body TEXT NOT NULL, Actor INTEGER NOT NULL, Changed TEXT NOT NULL);
            INSERT OR IGNORE INTO RuntimeSettings VALUES(1,0,'',0,CURRENT_TIMESTAMP);
            """;
        cmd.ExecuteNonQuery();
    }
    public SettingsState Load()
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT Body FROM RuntimeSettings WHERE Id=1";
        var body = (string)cmd.ExecuteScalar()!;
        return body == "" ? new(0, null, [], []) : JsonSerializer.Deserialize<SettingsState>(unprotect(body)) ?? throw new InvalidDataException();
    }
    public void Save(SettingsState state, long actor)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "UPDATE RuntimeSettings SET Version=$v,Body=$body,Actor=$actor,Changed=CURRENT_TIMESTAMP WHERE Id=1 AND Version=$old";
        cmd.Parameters.AddWithValue("$v", state.Version);
        cmd.Parameters.AddWithValue("$old", state.Version - 1);
        cmd.Parameters.AddWithValue("$actor", actor);
        cmd.Parameters.AddWithValue("$body", protect(JsonSerializer.Serialize(state)));
        if (cmd.ExecuteNonQuery() != 1) throw new SettingsConflict();
    }
}
