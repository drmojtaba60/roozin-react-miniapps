using Madar.Domain;
namespace Madar.Application;

public record CatalogChange(int Version, string Action, int? Id = null, ProductCategory? Category = null, CatalogItem? Product = null);
public interface ICatalogStore
{
    Inventory Load();
    bool Commit(Inventory data, long? image);
}
public sealed class CatalogService(ICatalogStore store)
{
    public Inventory Read(bool admin)
    {
        var data = store.Load();
        return admin ? data : data.Published();
    }
    public bool Apply(CatalogChange change)
    {
        var data = store.Load();
        if (data.Version != change.Version) return false;
        // The global revision grows on every change. Reserved IDs 0..5 belong to legacy invoices.
        int nextId = checked(100 + data.Version);
        switch (change.Action)
        {
            case "category" when change.Category is { } category:
                var c = category with { Id = change.Id ?? nextId, Name = category.Name?.Trim() ?? "" };
                if (change.Id == null) data.Categories.Add(c);
                else if (data.Categories.FindIndex(x => x.Id == change.Id) is int ci && ci >= 0) data.Categories[ci] = c;
                else throw new KeyNotFoundException();
                break;
            case "product" when change.Product is { } product:
                var p = product with { Id = change.Id ?? nextId, Title = product.Title?.Trim() ?? "", Sku = product.Sku?.Trim() ?? "", Description = product.Description?.Trim() ?? "" };
                if (change.Id == null) data.Products.Insert(0,p);
                else if (data.Products.FindIndex(x => x.Id == change.Id) is int pi && pi >= 0) data.Products[pi] = p;
                else throw new KeyNotFoundException();
                break;
            case "deleteCategory":
                if (data.Categories.RemoveAll(c => c.Id == change.Id) != 1) throw new KeyNotFoundException();
                break;
            case "deleteProduct":
                if (data.Products.RemoveAll(p => p.Id == change.Id) != 1) throw new KeyNotFoundException();
                break;
            default: throw new InvalidInput("درخواست تغییر کاتالوگ معتبر نیست.");
        }
        data.Validate();
        return store.Commit(data, change.Action == "product" ? change.Product?.Image : null);
    }
}
