using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;
public class HomeSlidesTests
{
    [Fact]
    public void PublicationIsOrderedScopedAndAtomic()
    {
        var path = Path.GetTempFileName();
        try
        {
            new SqliteGallery(path).Initialize();
            using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = path, DefaultTimeout = 5 }.ToString());
            db.Open();
            using var cmd = db.CreateCommand();
            cmd.CommandText = "INSERT INTO Gallery VALUES (1,'A','x','',1,1,1,X'01',X'01'),(2,'B','x','',1,1,1,X'02',X'02')";
            cmd.ExecuteNonQuery();
            var store = new SqliteHomeSlides(path);
            store.Initialize(false);
            Assert.Empty(store.Read("customer").Slides);
            var deck = new SlideDeck(1,6,[new(2,"B","","both",true),new(1,"A","","pwa",true),new(1,"hidden","","both",false)]);
            store.Save(deck);
            Assert.Equal(new[]{"B","A"},store.Read("pwa").Slides.Select(s=>s.Title));
            Assert.Single(store.Read("customer").Slides);
            Assert.Null(store.PublishedImage("customer",1));
            Assert.NotNull(store.PublishedImage("pwa",1));
            Assert.Throws<SlideConflict>(()=>store.Save(deck));
            Assert.Throws<InvalidInput>(()=>store.Save(new(2,6,[new(3,"bad","","both",true)])));
            Assert.Equal(3,store.Read().Slides.Length);
            new SqliteGallery(path).Delete(1,1);
            Assert.Single(store.Read().Slides);
            Assert.Equal(3,store.Read().Version);
        }
        finally
        {
            using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = path, DefaultTimeout = 5 }.ToString());
            SqliteConnection.ClearPool(db);
            File.Delete(path);
        }
    }
}
