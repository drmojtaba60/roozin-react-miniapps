namespace Madar.Domain;

public record ProductCategory(int Id, string Name, int? Parent, bool Active);
public record CatalogItem(int Id, string Title, string Sku, int Category, long Price, int Stock, string Description, long? Image, bool Active);
public record Inventory(int Version, List<ProductCategory> Categories, List<CatalogItem> Products)
{
    public Inventory Published()
    {
        var visible = new HashSet<int>();
        var children = Categories.Where(c => c.Active).ToLookup(c => c.Parent);
        void Visit(int? id)
        {
            foreach (var category in children[id])
                if (visible.Add(category.Id)) Visit(category.Id);
        }
        Visit(null);
        return new(Version, Categories.Where(c => visible.Contains(c.Id)).ToList(),
            Products.Where(p => p.Active && visible.Contains(p.Category)).ToList());
    }

    public void Validate()
    {
        var tree = Categories.ToDictionary(c => c.Id);
        var names = new HashSet<(int?, string)>();
        foreach (var c in Categories)
        {
            if (string.IsNullOrWhiteSpace(c.Name) || c.Name.Length > 60 || !names.Add((c.Parent, c.Name.Trim().ToUpperInvariant())))
                throw new InvalidInput("نام دسته نامعتبر یا در همین شاخه تکراری است.");
            var seen = new HashSet<int> { c.Id };
            for (int? parent = c.Parent; parent is int id;)
            {
                if (!tree.TryGetValue(id, out var node)) throw new InvalidInput("ابتدا زیردسته‌ها را منتقل کنید.");
                if (!seen.Add(id)) throw new InvalidInput("دسته نمی‌تواند زیرمجموعهٔ خودش باشد.");
                if (seen.Count > 8) throw new InvalidInput("حداکثر عمق دسته‌بندی هشت سطح است.");
                parent = node.Parent;
            }
        }
        var codes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var item in Products)
        {
            if (!tree.ContainsKey(item.Category)) throw new InvalidInput("دسته باید موجود باشد. برای حذف دسته ابتدا محصولات آن را منتقل کنید.");
            if (string.IsNullOrWhiteSpace(item.Title) || item.Title.Length > 110 || item.Description == null || item.Description.Length > 1500 ||
                item.Stock is < 0 or > 1000000 || item.Price is < 1 or > 100000000000)
                throw new InvalidInput("عنوان، توضیحات، قیمت یا موجودی کالا را بررسی کنید.");
            if (string.IsNullOrWhiteSpace(item.Sku) || item.Sku.Length > 40 || !codes.Add(item.Sku.Trim()))
                throw new InvalidInput("کد کالا باید یکتا و حداکثر ۴۰ نویسه باشد.");
        }
    }
}
