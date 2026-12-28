using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;
public class UserFilesTests
{
    [Fact]
    public void FilesRemainPrivateAndRetryIsIdempotent()
    {
        var path = Path.GetTempFileName();
        try
        {
            var store = new SqliteUserFiles(path);
            store.Initialize();
            var id = Guid.NewGuid();
            var file = store.Save(1, id, "سلام.txt", [1,2]);
            Assert.Equal(file, store.Save(1, id, file.Name, [1,2]));
            Assert.Equal(file, Assert.Single(store.List(1)));
            Assert.Throws<InvalidInput>(() => store.Save(1,id,file.Name,[3]));
            Assert.Empty(store.List(2));
            Assert.Throws<KeyNotFoundException>(() => store.Read(2,id));
            Assert.Throws<KeyNotFoundException>(() => store.Delete(2,id));
            Assert.Equal(new byte[]{1,2},store.Read(1,id).Bytes);
            store.Delete(1,id);
            Assert.Empty(store.List(1));
        }
        finally
        {
            using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = path, DefaultTimeout = 5 }.ToString());
            SqliteConnection.ClearPool(db);
            File.Delete(path);
        }
    }
    [Theory]
    [InlineData("../bad", 10)]
    [InlineData("empty", 0)]
    [InlineData("large", FileRules.Limit+1)]
    public void InvalidFilesAreRejected(string name,int size) =>
        Assert.Throws<InvalidInput>(() => FileRules.Check(Guid.NewGuid(),name,size));
}
