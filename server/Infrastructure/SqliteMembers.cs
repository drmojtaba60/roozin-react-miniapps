using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;

namespace Madar.Infrastructure;

public sealed class SqliteMembers(string file) : IMembers
{
    private const string Columns = "Id,Name,Email,City,Role,Version,Avatar IS NOT NULL";
    private SqliteConnection Open()
    {
        var connection = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        connection.Open();
        return connection;
    }
    public void Initialize()
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS Members (
                Id INTEGER PRIMARY KEY, Name TEXT NOT NULL, Email TEXT UNIQUE COLLATE NOCASE NOT NULL,
                City TEXT NOT NULL, Role TEXT NOT NULL CHECK(Role IN ('admin','customer')),
                PasswordHash TEXT NOT NULL, Version INTEGER NOT NULL DEFAULT 1, Avatar BLOB
            );
            """;
        cmd.ExecuteNonQuery();
    }
    public void Add(string name, string email, string city, string role, string hash)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "INSERT INTO Members(Name,Email,City,Role,PasswordHash) VALUES($n,$e,$c,$r,$h) ON CONFLICT(Email) DO NOTHING";
        cmd.Parameters.AddWithValue("$n", name);
        cmd.Parameters.AddWithValue("$e", email);
        cmd.Parameters.AddWithValue("$c", city);
        cmd.Parameters.AddWithValue("$r", role);
        cmd.Parameters.AddWithValue("$h", hash);
        cmd.ExecuteNonQuery();
    }
    private static Member Read(SqliteDataReader row) => new(row.GetInt64(0), row.GetString(1), row.GetString(2), row.GetString(3), row.GetString(4), row.GetInt32(5), row.GetBoolean(6));
    public Member? Find(long id)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = $"SELECT {Columns} FROM Members WHERE Id=$id";
        cmd.Parameters.AddWithValue("$id", id);
        using var row = cmd.ExecuteReader();
        return row.Read() ? Read(row) : null;
    }
    public LoginInfo? Account(string email)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = $"SELECT {Columns},PasswordHash FROM Members WHERE Email=$email";
        cmd.Parameters.AddWithValue("$email", email);
        using var row = cmd.ExecuteReader();
        return row.Read() ? new(Read(row), row.GetString(7)) : null;
    }
    public byte[]? Photo(long id)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT Avatar FROM Members WHERE Id=$id";
        cmd.Parameters.AddWithValue("$id", id);
        return cmd.ExecuteScalar() as byte[];
    }
    public Page Search(string query, int page, int size)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        const string filter = " FROM Members WHERE instr(Name,$q)>0 OR instr(lower(Email),lower($q))>0 OR instr(City,$q)>0";
        cmd.CommandText = "SELECT COUNT(*)" + filter;
        cmd.Parameters.AddWithValue("$q", query);
        int count = Convert.ToInt32(cmd.ExecuteScalar());
        cmd.CommandText = $"SELECT {Columns}" + filter + " ORDER BY Id LIMIT $size OFFSET $offset";
        cmd.Parameters.AddWithValue("$size", size);
        cmd.Parameters.AddWithValue("$offset", (page - 1) * size);
        using var row = cmd.ExecuteReader();
        var list = new List<Member>();
        while (row.Read()) list.Add(Read(row));
        return new(list, count);
    }
    public Member Save(Member member, int expected, bool replace, byte[]? photo)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = $"""
            UPDATE Members SET Name=$n,City=$c,Version=Version+1,
            Avatar=CASE WHEN $replace THEN $photo ELSE Avatar END
            WHERE Id=$id AND Version=$v RETURNING {Columns}
            """;
        cmd.Parameters.AddWithValue("$n", member.Name);
        cmd.Parameters.AddWithValue("$c", member.City);
        cmd.Parameters.AddWithValue("$id", member.Id);
        cmd.Parameters.AddWithValue("$v", expected);
        cmd.Parameters.AddWithValue("$replace", replace);
        cmd.Parameters.Add("$photo", SqliteType.Blob).Value = (object?)photo ?? DBNull.Value;
        using var row = cmd.ExecuteReader();
        if (!row.Read()) throw new StaleProfile();
        return Read(row);
    }
}
