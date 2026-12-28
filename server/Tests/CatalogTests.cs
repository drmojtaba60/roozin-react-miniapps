using Madar.Application;
using Madar.Infrastructure;
using Madar.Domain;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;
public sealed class CatalogTests : IDisposable
{
    readonly string file = Path.GetTempFileName();
    readonly CatalogService service;
    public CatalogTests()
    {
        new SqliteGallery(file).Initialize();
        var store=new SqliteCatalog(file);
        store.Initialize(true);
        service=new(store);
    }
    [Fact]
    public void ParentVisibilityAndCycles()
    {
        Assert.Throws<InvalidInput>(()=>service.Apply(new(1,"category",1,new(1,"کالا",6,true))));
        Assert.Throws<InvalidInput>(()=>service.Apply(new(1,"deleteCategory",1)));
        Assert.Throws<InvalidInput>(()=>service.Apply(new(1,"deleteCategory",6)));
        Assert.True(service.Apply(new(1,"category",1,new(1,"کالا",null,false))));
        Assert.Equal(2,service.Read(false).Products.Count);
        Assert.Equal(6,service.Read(true).Products.Count);
        Assert.False(service.Apply(new(1,"deleteProduct",0)));
        Assert.True(service.Apply(new(2,"category",2,new(2,"صدا",null,true))));
        Assert.Equal(4,service.Read(false).Products.Count);
    }
    [Fact]
    public void CatalogCrudAndValidation()
    {
        Assert.True(service.Apply(new(1,"category",Category:new(0,"new",null,true))));
        var id=service.Read(true).Categories.Last().Id;
        CatalogItem product=new(0,"item","S1",id,10,3,"",null,true);
        Assert.True(service.Apply(new(2,"product",Product:product)));
        var key=service.Read(false).Products.First().Id;
        Assert.Throws<InvalidInput>(()=>service.Apply(new(3,"product",Product:product with{Sku="s1"})));
        Assert.Throws<InvalidInput>(()=>service.Apply(new(3,"product",key,Product:product with{Image=50})));
        Assert.Throws<InvalidInput>(()=>service.Apply(new(3,"product",key,Product:product with{Stock=-1})));
        Assert.True(service.Apply(new(3,"product",key,Product:product with{Active=false})));
        Assert.DoesNotContain(service.Read(false).Products,p=>p.Id==key);
        Assert.True(service.Apply(new(4,"deleteProduct",key)));
        Assert.True(service.Apply(new(5,"deleteCategory",id)));
    }
    public void Dispose()
    {
        using var db=new SqliteConnection(new SqliteConnectionStringBuilder{DataSource=file,DefaultTimeout=5}.ToString());
        SqliteConnection.ClearPool(db);
        File.Delete(file);
    }
}
