using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;
public class CommunityTests
{
    [Fact]
    public void PublicationRequiresFreshConsentAndModeration()
    {
        var path = Path.GetTempFileName();
        try
        {
            var db = new SqliteCommunity(path);
            db.Initialize(false);
            Member user = new(7,"First Last","private@example.test","","customer",1,false);
            Assert.Throws<InvalidInput>(()=>db.Submit(user,new(0,"bad")));
            db.Submit(user,new(5,"first"));
            Assert.Empty(db.Reviews(true));
            Assert.Empty(db.Reviews(false,8));
            var review = Assert.Single(db.Reviews(false,7));
            Assert.True(db.Moderate(review.Id,1,"published"));
            Assert.Equal("First",Assert.Single(db.Reviews(true)).Author);
            db.Submit(user,new(3,"updated"));
            Assert.False(db.Moderate(review.Id,2,"published"));
            Assert.Empty(db.Reviews(true));
            Assert.True(db.Moderate(review.Id,3,"hidden"));
            Assert.True(db.Moderate(review.Id,4,"delete"));
            Assert.Empty(db.Reviews(false));
            Assert.True(db.Save(new(1,[new("A","X","sea",false),new("B","Y","sun",true)])));
            Assert.False(db.Save(new(1,[])));
            Assert.Equal("B",Assert.Single(db.About(true).Chapters).Title);
            Assert.Throws<InvalidInput>(()=>db.Save(new(2,[new("","","sea",true)])));
        }
        finally
        {
            using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = path, DefaultTimeout = 5 }.ToString());
            SqliteConnection.ClearPool(db);
            File.Delete(path);
        }
    }
}
