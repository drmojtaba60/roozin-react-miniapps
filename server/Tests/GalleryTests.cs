using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using SkiaSharp;
using Xunit;
namespace Madar.Tests;

public sealed class GalleryTests : IDisposable
{
    readonly string file = Path.Combine(Path.GetTempPath(), Guid.NewGuid() + ".sqlite");
    readonly SqliteGallery gallery;
    readonly byte[] bytes;
    public GalleryTests()
    {
        gallery = new(file);
        gallery.Initialize();
        using var bitmap = new SKBitmap(800, 400);
        bitmap.Erase(SKColors.Teal);
        using var image = bitmap.Encode(SKEncodedImageFormat.Png, 100);
        bytes = image.ToArray();
    }
    [Fact]
    public void FilterSortPage()
    {
        gallery.Add(new("باغ", "فضا", ""), bytes);
        var row = gallery.Add(new("آسمان", "فضا", ""), bytes);
        gallery.Add(new("گل", "طبیعت", ""), bytes);
        var query = new GalleryQuery(null, "فضا", "name", true, null, null, false, 1, 1);
        var page = gallery.Search(query);
        Assert.Equal(2, page.Total);
        Assert.Equal(row.Id, Assert.Single(page.Items).Id);
        Assert.Equal("باغ", Assert.Single(gallery.Search(query with { Page = 2 }).Items).Name);
        Assert.Empty(gallery.Search(query with { Until = row.Created, Q = "آسمان" }).Items);
        Assert.Throws<InvalidInput>(() => gallery.Search(query with { Sort = "unknown" }));
    }
    [Fact]
    public void PersistPreviewAndVersion()
    {
        var row = gallery.Add(new("test", "nature", ""), bytes);
        using var thumb = SKBitmap.Decode(gallery.File(row.Id, true)!);
        Assert.Equal(480, thumb.Width);
        Assert.Equal(240, thumb.Height);
        var edit = gallery.Edit(row.Id, row.Version, new("new", "test", "info"));
        Assert.Equal(row.Created, edit.Created);
        Assert.Throws<GalleryConflict>(() => gallery.Delete(row.Id, row.Version));
        gallery.Delete(row.Id, edit.Version);
        gallery.Initialize();
        Assert.Null(gallery.File(row.Id, false));
    }
    [Fact]
    public void BadInput()
    {
        Assert.Throws<InvalidInput>(() => gallery.Add(new("test", "test", ""), [1, 2]));
        Assert.Throws<InvalidInput>(() => gallery.Add(new(" ", "test", ""), bytes));
    }
    public void Dispose()
    {
        using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        SqliteConnection.ClearPool(db);
        File.Delete(file);
    }
}
