using System.Text.Json;
using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;
namespace Madar.Infrastructure;

public sealed class SqliteCommunity(string file) : ICommunity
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
            CREATE TABLE IF NOT EXISTS SiteReviews(
              Id INTEGER PRIMARY KEY AUTOINCREMENT, Owner INTEGER UNIQUE, Author TEXT NOT NULL, Body TEXT NOT NULL,
              Stars INTEGER NOT NULL, State TEXT NOT NULL, Version INTEGER NOT NULL DEFAULT 1);
            CREATE TABLE IF NOT EXISTS AboutPage(Id INTEGER PRIMARY KEY, Version INTEGER NOT NULL, Chapters TEXT NOT NULL);
            """;
        cmd.ExecuteNonQuery();
        Chapter[] chapters = demo ? [
            new("از یک میز کار شروع کردیم","مدار از یک پرسش ساده شکل گرفت. چطور می‌شود ابزارهای روزمره را کنار هم گذاشت تا از انتخاب تا تحویل، همه چیز روشن باشد؟","sun",true),
            new("پشت هر سفارش، یک تیم","طراح، پشتیبان و همکار تحویل کنار هم کار می‌کنند. برای ما تجربهٔ خرید با فشردن دکمهٔ پرداخت تمام نمی‌شود.","sea",true),
            new("قدم بعدی را با هم می‌سازیم","از تجربه‌تان برایمان بنویسید. گاهی یک جمله دربارهٔ پیدا نکردن یک دکمه، مسیر طراحی بعدی را تغییر می‌دهد.","sky",true)
        ] : [];
        cmd.CommandText = "INSERT OR IGNORE INTO AboutPage VALUES(1,1,$data)";
        cmd.Parameters.AddWithValue("$data", JsonSerializer.Serialize(chapters));
        if (cmd.ExecuteNonQuery() == 1 && demo)
        {
            cmd.CommandText = """
                INSERT INTO SiteReviews(Author,Body,Stars,State) VALUES
                ('هستی · نمونه','روی گوشی خیلی راحت بین محصولات گشتم و برای مقایسه لازم نبود مدام به صفحهٔ قبل برگردم.',5,'published'),
                ('امیر · نمونه','برای میز کارم دنبال یک هدفون بودم. دسته‌بندی‌ها کمکم کرد سریع‌تر انتخاب کنم. کاش رنگ‌های بیشتری هم داشتید.',4,'published'),
                ('نیلوفر · نمونه','چیزی که دوست داشتم این بود که بعد از خرید هم می‌دانستم سفارشم در چه مرحله‌ای است.',5,'published');
                """;
            cmd.ExecuteNonQuery();
        }
        tx.Commit();
    }
    public List<SiteReview> Reviews(bool published, long? owner = null)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            SELECT Id,Author,Body,Stars,State,Version FROM SiteReviews
            WHERE ($public=0 OR State='published') AND ($owner IS NULL OR Owner=$owner)
            ORDER BY State='pending' DESC, Id DESC
            """;
        cmd.Parameters.AddWithValue("$public", published);
        cmd.Parameters.AddWithValue("$owner", (object?)owner ?? DBNull.Value);
        using var rows = cmd.ExecuteReader();
        List<SiteReview> result = [];
        while (rows.Read()) result.Add(new(rows.GetInt64(0),rows.GetString(1),rows.GetString(2),rows.GetInt32(3),rows.GetString(4),rows.GetInt32(5)));
        return result;
    }
    public void Submit(Member member, ReviewInput input)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            INSERT INTO SiteReviews(Owner,Author,Body,Stars,State) VALUES($id,$name,$text,$stars,'pending')
            ON CONFLICT(Owner) DO UPDATE SET Author=excluded.Author,Body=excluded.Body,Stars=excluded.Stars,State='pending',Version=Version+1
            """;
        cmd.Parameters.AddWithValue("$id",member.Id);
        cmd.Parameters.AddWithValue("$name",member.Name.Trim().Split(' ')[0]);
        cmd.Parameters.AddWithValue("$text",input.Clean());
        cmd.Parameters.AddWithValue("$stars",input.Stars);
        cmd.ExecuteNonQuery();
    }
    public bool Moderate(long id, int version, string state)
    {
        if (state is not ("published" or "hidden" or "delete")) throw new InvalidInput("وضعیت نظر نامعتبر است.");
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = (state == "delete" ? "DELETE FROM SiteReviews" : "UPDATE SiteReviews SET State=$state,Version=Version+1") + " WHERE Id=$id AND Version=$version";
        if (state != "delete") cmd.Parameters.AddWithValue("$state",state);
        cmd.Parameters.AddWithValue("$id",id);
        cmd.Parameters.AddWithValue("$version",version);
        return cmd.ExecuteNonQuery()==1;
    }
    public AboutPage About(bool published)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT Version,Chapters FROM AboutPage WHERE Id=1";
        using var r = cmd.ExecuteReader();
        r.Read();
        var chapters = JsonSerializer.Deserialize<Chapter[]>(r.GetString(1))!;
        return new(r.GetInt32(0),published ? chapters.Where(c=>c.Visible).ToArray() : chapters);
    }
    public bool Save(AboutPage page)
    {
        page.Validate();
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "UPDATE AboutPage SET Chapters=$data, Version=Version+1 WHERE Id=1 AND Version=$version";
        cmd.Parameters.AddWithValue("$data",JsonSerializer.Serialize(page.Chapters));
        cmd.Parameters.AddWithValue("$version",page.Version);
        return cmd.ExecuteNonQuery()==1;
    }
}
