using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;
using SkiaSharp;
namespace Madar.Infrastructure;

public sealed class SqliteGallery(string file) : IGallery
{
    const string Fields = "Id,Name,Category,Description,Created,Updated,Version";
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        db.Open();
        db.CreateCollation("Persian", (a, b) => string.Compare(a, b, true, System.Globalization.CultureInfo.GetCultureInfo("fa-IR")));
        return db;
    }
    public void Initialize(string? samplePath = null)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT count(*) FROM sqlite_master WHERE type='table' AND name='Gallery'";
        var first = (long)cmd.ExecuteScalar()! == 0;
        cmd.CommandText = """
 CREATE TABLE IF NOT EXISTS Gallery(
 Id INTEGER PRIMARY KEY AUTOINCREMENT,Name TEXT NOT NULL,Category TEXT NOT NULL,Description TEXT NOT NULL,
 Created INTEGER NOT NULL,Updated INTEGER NOT NULL,Version INTEGER NOT NULL DEFAULT 1,
 Image BLOB NOT NULL,Thumb BLOB NOT NULL);
 CREATE INDEX IF NOT EXISTS GalleryDates ON Gallery(Created,Id);
 """;
        cmd.ExecuteNonQuery();
        if (!first || samplePath == null) return;
        foreach (var (key, name, category) in new[]{
 ("coral-square","باغ مرجانی","دریا"),("marshland-birds-square","پرندگان تالاب","حیات وحش"),
 ("typewriter","ماشین تحریر","زندگی"),("parthenon-square","پارتنون","معماری"),
 ("flower-meadow-square","دشت گل‌ها","طبیعت"),("akaka-falls-state-park-flora","سبزِ بارانی","طبیعت"),
 ("dallas-creek-square","درهٔ دالاس","طبیعت")})
        {
            var path = Path.Combine(samplePath, key + ".webp");
            if (System.IO.File.Exists(path)) Add(new Caption(name, category, ""), System.IO.File.ReadAllBytes(path));
        }
    }
    static Picture Read(SqliteDataReader r) => new(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetInt64(4), r.GetInt64(5), r.GetInt32(6));
    public GalleryPage Search(GalleryQuery q)
    {
        int page = q.Page ?? 1, size = q.Size ?? 12;
        if (page is < 1 or > 1000000 || size is < 1 or > 48 || q.From >= q.Until || q.Q?.Length > 100 || q.Category?.Length > 50) throw new InvalidInput("صفحه یا فیلتر معتبر نیست.");
        var order = q.Sort switch { "name" => "Name COLLATE Persian", "category" => "Category COLLATE Persian", "updated" => "Updated", null or "created" => "Created", _ => throw new InvalidInput("مرتب‌سازی نامعتبر است.") };
        var dir = q.Asc == true ? "ASC" : "DESC";
        var date = q.Modified == true ? "Updated" : "Created";
        using var db = Open();
        using var cmd = db.CreateCommand();
        var where = $" FROM Gallery WHERE instr(lower(Name),lower($q))>0 AND ($cat='' OR Category=$cat) AND {date}>=$start AND {date}<$end";
        cmd.CommandText = $"SELECT {Fields}" + where + $" ORDER BY {order} {dir},Id {dir} LIMIT $size OFFSET $offset; SELECT count(*)" + where + "; SELECT DISTINCT Category FROM Gallery ORDER BY Category COLLATE Persian;";
        cmd.Parameters.AddWithValue("$q", q.Q?.Trim() ?? "");
        cmd.Parameters.AddWithValue("$cat", q.Category ?? "");
        cmd.Parameters.AddWithValue("$start", q.From ?? 0);
        cmd.Parameters.AddWithValue("$end", q.Until ?? long.MaxValue);
        cmd.Parameters.AddWithValue("$size", size);
        cmd.Parameters.AddWithValue("$offset", (page - 1) * size);
        using var r = cmd.ExecuteReader();
        List<Picture> items = []; while (r.Read()) items.Add(Read(r));
        r.NextResult(); r.Read(); int total = r.GetInt32(0);
        r.NextResult(); List<string> cats = []; while (r.Read()) cats.Add(r.GetString(0));
        return new(items, total, cats);
    }
    public byte[]? File(long id, bool thumb)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        cmd.CommandText = thumb ? "SELECT Thumb FROM Gallery WHERE Id=$id" : "SELECT Image FROM Gallery WHERE Id=$id";
        cmd.Parameters.AddWithValue("$id", id);
        return cmd.ExecuteScalar() as byte[];
    }
    static void Bind(SqliteCommand cmd, Caption input)
    {
        var caption = input.Validate();
        cmd.Parameters.AddWithValue("$name", caption.Name);
        cmd.Parameters.AddWithValue("$cat", caption.Category);
        cmd.Parameters.AddWithValue("$desc", caption.Description);
        cmd.Parameters.AddWithValue("$now", DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
    }
    public Picture Add(Caption caption, byte[] image)
    {
        if (image.Length is 0 or > Profiles.Limit) throw new InvalidInput("حداکثر حجم تصویر ۲ مگابایت است.");
        using var data = SKData.CreateCopy(image);
        using var codec = SKCodec.Create(data);
        if (codec == null || codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp) || codec.Info.Width > 4096 || codec.Info.Height > 4096 || (long)codec.Info.Width * codec.Info.Height > 12000000) throw new InvalidInput("تصویر JPG، PNG یا WebP تا ۱۲ مگاپیکسل و ضلع ۴۰۹۶ انتخاب کنید.");
        using var bitmap = new SKBitmap(codec.Info.Width, codec.Info.Height);
        if (codec.GetPixels(bitmap.Info, bitmap.GetPixels()) != SKCodecResult.Success) throw new InvalidInput("تصویر خراب است.");
        using var original = bitmap.Encode(SKEncodedImageFormat.Webp, 92);
        double scale = Math.Min(1, 480d / Math.Max(bitmap.Width, bitmap.Height));
        using var preview = bitmap.Resize(new SKImageInfo(Math.Max(1, (int)(bitmap.Width * scale)), Math.Max(1, (int)(bitmap.Height * scale))), new SKSamplingOptions(SKFilterMode.Linear));
        using var thumb = preview.Encode(SKEncodedImageFormat.Webp, 82);
        using var db = Open(); using var cmd = db.CreateCommand();
        Bind(cmd, caption);
        cmd.CommandText = $"INSERT INTO Gallery(Name,Category,Description,Created,Updated,Image,Thumb) VALUES($name,$cat,$desc,$now,$now,$img,$thumb) RETURNING {Fields}";
        cmd.Parameters.AddWithValue("$img", original.ToArray()); cmd.Parameters.AddWithValue("$thumb", thumb.ToArray());
        using var r = cmd.ExecuteReader(); r.Read(); return Read(r);
    }
    public Picture Edit(long id, int version, Caption caption)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        Bind(cmd, caption);
        cmd.CommandText = $"UPDATE Gallery SET Name=$name,Category=$cat,Description=$desc,Updated=$now,Version=Version+1 WHERE Id=$id AND Version=$v RETURNING {Fields}";
        cmd.Parameters.AddWithValue("$id", id); cmd.Parameters.AddWithValue("$v", version);
        using var r = cmd.ExecuteReader(); if (!r.Read()) throw new GalleryConflict(); return Read(r);
    }
    public void Delete(long id, int version)
    {
        using var db = Open(); using var cmd = db.CreateCommand();
        cmd.CommandText = "DELETE FROM Gallery WHERE Id=$id AND Version=$v; SELECT changes();";
        cmd.Parameters.AddWithValue("$id", id); cmd.Parameters.AddWithValue("$v", version);
        if ((long)cmd.ExecuteScalar()! != 1) throw new GalleryConflict();
    }
}
