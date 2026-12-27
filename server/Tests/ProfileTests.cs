using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using SkiaSharp;
using Xunit;

namespace Madar.Tests;

public sealed class ProfileTests : IDisposable
{
    private readonly string file = Path.Combine(Path.GetTempPath(), Guid.NewGuid() + ".sqlite");
    private readonly SqliteMembers db;
    private readonly Profiles app;
    public ProfileTests()
    {
        db = new SqliteMembers(file);
        db.Initialize();
        db.Add("مینا", "a@example.test", "تهران", "customer", "");
        db.Add("علی", "b@example.test", "تبریز", "admin", "");
        app = new Profiles(db, new PhotoProcessor());
    }
    private static byte[] Photo(int w, int h, SKEncodedImageFormat fmt = SKEncodedImageFormat.Jpeg)
    {
        using var bitmap = new SKBitmap(w, h);
        bitmap.Erase(SKColors.Red);
        using var data = bitmap.Encode(fmt, 90);
        return data.ToArray();
    }
    [Fact]
    public void AvatarPersistsUntilRemoved()
    {
        var changed = app.SetPhoto(1, 1, Photo(256, 256));
        Assert.True(changed.HasAvatar);
        var reopened = new SqliteMembers(file);
        using var image = SKBitmap.Decode(reopened.Photo(1)!);
        Assert.Equal(256, image.Width);
        Assert.True(app.Update(1, 2, "مینا نوری", "شیراز").HasAvatar);
        Assert.False(app.DeletePhoto(1, 3).HasAvatar);
        Assert.Null(db.Photo(1));
    }
    [Fact]
    public void StaleWriteDoesNotReplaceNewerAvatar()
    {
        app.SetPhoto(1, 1, Photo(128, 128));
        Assert.Throws<StaleProfile>(() => app.DeletePhoto(1, 1));
        Assert.Throws<StaleProfile>(() => app.Update(1, 1, "مینا نوری", "تهران"));
        Assert.NotNull(db.Photo(1));
    }
    [Fact]
    public void InvalidUploadsAreRejectedWithoutMutation()
    {
        foreach (var bytes in new[] { Photo(100, 100), Photo(256, 512), Photo(1025, 1025), Photo(256, 256, SKEncodedImageFormat.Png), new byte[] { 1, 2, 3 }, new byte[Profiles.Limit + 1] })
            Assert.Throws<InvalidInput>(() => app.SetPhoto(1, 1, bytes));
        Assert.Equal(1, app.Get(1).Version);
        Assert.Throws<InvalidInput>(() => app.Update(1, 1, " ", "تهران"));
    }
    [Fact]
    public void DirectoryReturnsAllRolesAndPaginates()
    {
        Assert.Equal(2, app.Search(null, 1, 1).Total);
        Assert.Equal("admin", app.Search(null, 2, 1).Items.Single().Role);
        Assert.Equal("مینا", app.Search("تهر", 1, 9).Items.Single().Name);
        Assert.Throws<InvalidInput>(() => app.Search(null, 0, 20));
        Assert.Throws<KeyNotFoundException>(() => app.Get(999));
    }
    public void Dispose()
    {
        SqliteConnection.ClearAllPools();
        File.Delete(file);
    }
}
