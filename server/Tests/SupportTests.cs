using Madar.Application;
using Madar.Infrastructure;
using Madar.Domain;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;
public class SupportTests
{
    [Fact]
    public void PrivateInboxAndPublication()
    {
        var path=Path.GetTempFileName();
        try
        {
            var db=new SqliteSupport(path);
            db.Initialize(false);
            var page=db.Read(true) with {Items=[new("a","q","reply",false),new("a","public","answer",true)]};
            Assert.True(db.Save(page));
            Assert.False(db.Save(page));
            Assert.Equal("public",Assert.Single(db.Read(false).Items).Question);
            Assert.Equal(2,db.Read(true).Items.Length);
            Assert.Throws<InvalidInput>(()=>db.Save(page with{Email="invalid"}));
            Member user=new(1,"A","a@example.test","","customer",1,false);
            Assert.Throws<InvalidInput>(()=>db.Send(user,new("subject"," ")));
            var id=db.Send(user,new("subject","body"));
            Assert.Empty(db.Inbox(2));
            Assert.Single(db.Inbox(null));
            Assert.True(db.Answer(id,new(1,"reply")));
            Assert.False(db.Answer(id,new(1,"stale")));
            Assert.Equal("reply",Assert.Single(db.Inbox(1)).Reply);
            Assert.False(db.Delete(id,1));
            Assert.True(db.Delete(id,2));
            Assert.Empty(db.Inbox(1));
        }
        finally
        {
            using var db=new SqliteConnection(new SqliteConnectionStringBuilder{DataSource=path,DefaultTimeout=5}.ToString());
            SqliteConnection.ClearPool(db);
            File.Delete(path);
        }
    }
}
