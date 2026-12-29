using Madar.Application;
using Microsoft.Data.Sqlite;

namespace Madar.Infrastructure;

public sealed class SqliteChatLog(string file) : IChatLog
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
            CREATE TABLE IF NOT EXISTS ChatLog(
              Id INTEGER PRIMARY KEY, MemberId INTEGER NOT NULL REFERENCES Members(Id),
              Thread TEXT NOT NULL, Asked INTEGER NOT NULL, Prompt TEXT NOT NULL,
              Model TEXT NOT NULL, Answer TEXT, Finished INTEGER, Status TEXT NOT NULL DEFAULT 'pending');
            CREATE INDEX IF NOT EXISTS ChatOwner ON ChatLog(MemberId,Thread,Id);
            CREATE INDEX IF NOT EXISTS ChatDate ON ChatLog(Asked);
            UPDATE ChatLog SET Status='interrupted' WHERE Status='pending' AND Asked < $cutoff;
            """;
        cmd.Parameters.AddWithValue("$cutoff", DateTimeOffset.UtcNow.AddMinutes(-2).ToUnixTimeMilliseconds());
        cmd.ExecuteNonQuery();
    }

    public long Start(long member, Guid thread, string prompt, string model, long at)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "INSERT INTO ChatLog(MemberId,Thread,Asked,Prompt,Model) VALUES($m,$t,$at,$q,$model) RETURNING Id";
        cmd.Parameters.AddWithValue("$m", member);
        cmd.Parameters.AddWithValue("$t", thread.ToString());
        cmd.Parameters.AddWithValue("$at", at);
        cmd.Parameters.AddWithValue("$q", prompt);
        cmd.Parameters.AddWithValue("$model", model);
        return (long)cmd.ExecuteScalar()!;
    }

    private const string Select = """
        SELECT c.Id,c.MemberId,m.Name,c.Thread,c.Asked,c.Prompt,c.Model,c.Answer,c.Finished,c.Status
        FROM ChatLog c JOIN Members m ON m.Id=c.MemberId WHERE
        """;
    private static List<Exchange> Rows(SqliteCommand cmd)
    {
        using var r = cmd.ExecuteReader();
        var rows = new List<Exchange>();
        while (r.Read()) rows.Add(new(r.GetInt64(0), r.GetInt64(1), r.GetString(2), Guid.Parse(r.GetString(3)),
            r.GetInt64(4), r.GetString(5), r.GetString(6), r.IsDBNull(7) ? null : r.GetString(7),
            r.IsDBNull(8) ? null : r.GetInt64(8), r.GetString(9)));
        return rows;
    }
    public Exchange Finish(long id, string? answer, string status)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "UPDATE ChatLog SET Answer=$a,Finished=$f,Status=$s WHERE Id=$id AND Status='pending'";
        cmd.Parameters.AddWithValue("$a", (object?)answer ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$f", DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
        cmd.Parameters.AddWithValue("$s", status);
        cmd.Parameters.AddWithValue("$id", id);
        cmd.ExecuteNonQuery();
        cmd.CommandText = Select + " c.Id=$id";
        return Rows(cmd).Single();
    }
    public List<Exchange> Context(long owner, Guid thread)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = Select + " c.MemberId=$owner AND c.Thread=$t AND c.Status='ok' ORDER BY c.Id DESC LIMIT 4";
        cmd.Parameters.AddWithValue("$owner", owner);
        cmd.Parameters.AddWithValue("$t", thread.ToString());
        return Rows(cmd).AsEnumerable().Reverse().ToList();
    }

    public ChatPage Read(long? owner, ChatFilter f)
    {
        using var db = Open();
        using var tx = db.BeginTransaction(deferred:true);
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        var conditions = new List<string> { "1=1" };
        void Add(string clause, string key, object? value)
        {
            if (value is null or "") return;
            conditions.Add(clause);
            cmd.Parameters.AddWithValue(key, value);
        }
        Add("c.MemberId=$owner", "$owner", owner);
        Add("c.Thread=$t", "$t", f.Thread?.ToString());
        Add("c.Asked >= $from", "$from", f.From);
        Add("c.Asked < $until", "$until", f.Until);
        Add("(instr(lower(m.Name),lower($u))>0 OR instr(lower(m.Email),lower($u))>0 OR CAST(m.Id AS TEXT)=$u)", "$u", f.User?.Trim());
        Add("instr(lower(c.Prompt),lower($q))>0", "$q", f.Prompt?.Trim());
        Add("instr(lower(c.Answer),lower($a))>0", "$a", f.Answer?.Trim());
        var where = " " + string.Join(" AND ", conditions);
        cmd.CommandText = "SELECT COUNT(*) FROM ChatLog c JOIN Members m ON m.Id=c.MemberId WHERE" + where;
        var count = Convert.ToInt32(cmd.ExecuteScalar());
        cmd.CommandText = Select + where + " ORDER BY c.Id DESC LIMIT 20 OFFSET $offset";
        cmd.Parameters.AddWithValue("$offset", (f.Page - 1L) * 20);
        return new(Rows(cmd), count);
    }
}
