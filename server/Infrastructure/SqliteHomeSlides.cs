using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;
namespace Madar.Infrastructure;

public sealed class SqliteHomeSlides(string file) : IHomeSlides
{
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        db.Open();
        return db;
    }
    public void Initialize(bool demo)
    {
        using var db = Open();
        using var tx = db.BeginTransaction();
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            CREATE TABLE IF NOT EXISTS HomeDeck(Id INTEGER PRIMARY KEY, Version INTEGER, Seconds INTEGER);
            CREATE TABLE IF NOT EXISTS HomeSlides(Position INTEGER PRIMARY KEY, ImageId INTEGER, Title TEXT, Subtitle TEXT, Audience TEXT, Enabled INTEGER);
            CREATE TRIGGER IF NOT EXISTS RemoveHomeSlide AFTER DELETE ON Gallery
            BEGIN
              UPDATE HomeDeck SET Version=Version+1 WHERE EXISTS(SELECT 1 FROM HomeSlides WHERE ImageId=OLD.Id);
              DELETE FROM HomeSlides WHERE ImageId=OLD.Id;
            END;
            """;
        cmd.ExecuteNonQuery();
        cmd.CommandText = "INSERT OR IGNORE INTO HomeDeck VALUES(1,1,6)";
        if (cmd.ExecuteNonQuery() == 1 && demo)
        {
            cmd.CommandText = """
                INSERT INTO HomeSlides
                SELECT Id,Id,Name,Category,'both',1 FROM Gallery
                WHERE (Id=1 AND Name='باغ مرجانی') OR (Id=5 AND Name='دشت گل‌ها') OR (Id=7 AND Name='درهٔ دالاس');
                """;
            cmd.ExecuteNonQuery();
        }
        tx.Commit();
    }
    const string Published = "Enabled=1 AND Audience IN ('both',$panel)";
    public SlideDeck Read(string? audience = null)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            SELECT Version,Seconds,ImageId,Title,Subtitle,Audience,Enabled FROM HomeDeck
            LEFT JOIN HomeSlides ON
            """ + " " + (audience == null ? "1=1" : Published) + " ORDER BY Position";
        if (audience != null) cmd.Parameters.AddWithValue("$panel", audience);
        using var rows = cmd.ExecuteReader();
        rows.Read();
        var version = rows.GetInt32(0);
        var seconds = rows.GetInt32(1);
        List<HomeSlide> slides = [];
        do
        {
            if (!rows.IsDBNull(2)) slides.Add(new(rows.GetInt64(2), rows.GetString(3), rows.GetString(4), rows.GetString(5), rows.GetBoolean(6)));
        } while (rows.Read());
        return new(version, seconds, slides.ToArray());
    }
    public byte[]? PublishedImage(string audience, long id)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT Image FROM Gallery JOIN HomeSlides ON Gallery.Id=ImageId WHERE ImageId=$id AND " + Published;
        cmd.Parameters.AddWithValue("$panel", audience);
        cmd.Parameters.AddWithValue("$id", id);
        return cmd.ExecuteScalar() as byte[];
    }
    public void Save(SlideDeck deck)
    {
        deck.Validate();
        using var db = Open();
        using var tx = db.BeginTransaction();
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = "UPDATE HomeDeck SET Version=Version+1,Seconds=$seconds WHERE Version=$version";
        cmd.Parameters.AddWithValue("$seconds", deck.Seconds);
        cmd.Parameters.AddWithValue("$version", deck.Version);
        if (cmd.ExecuteNonQuery() != 1) throw new SlideConflict();
        cmd.CommandText = "DELETE FROM HomeSlides";
        cmd.ExecuteNonQuery();
        foreach (var slide in deck.Slides)
        {
            cmd.Parameters.Clear();
            cmd.CommandText = "INSERT INTO HomeSlides(ImageId,Title,Subtitle,Audience,Enabled) SELECT Id,$title,$subtitle,$panel,$enabled FROM Gallery WHERE Id=$id";
            cmd.Parameters.AddWithValue("$id", slide.ImageId);
            cmd.Parameters.AddWithValue("$title", slide.Title.Trim());
            cmd.Parameters.AddWithValue("$subtitle", slide.Subtitle.Trim());
            cmd.Parameters.AddWithValue("$panel", slide.Audience);
            cmd.Parameters.AddWithValue("$enabled", slide.Enabled);
            if (cmd.ExecuteNonQuery() != 1) throw new InvalidInput("تصویر در گالری موجود نیست.");
        }
        tx.Commit();
    }
}
