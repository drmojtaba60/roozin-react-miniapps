using Madar.Application;
using Madar.Infrastructure;
internal static class CatalogEndpoints
{
    public static void RegisterCatalog(this IServiceCollection services, string directory, bool demo)
    {
        var catalog = new SqliteCatalog(Path.Combine(directory,demo?"demo.sqlite":"madar.sqlite"));
        catalog.Initialize(demo);
        services.AddSingleton<ICatalogStore>(catalog);
        services.AddScoped<CatalogService>();
    }
    public static void MapCatalog(this RouteGroupBuilder api)
    {
        api.MapGet("/catalog",(CatalogService service)=>service.Read(false));
        api.MapGet("/catalog/images/{id:long}",(long id,CatalogService service,IGallery gallery)=>
            service.Read(false).Products.Any(p=>p.Image==id) && gallery.File(id,false) is byte[] bytes
                ? Results.File(bytes,"image/webp") : Results.NotFound());
        var admin=api.MapGroup("/admin/catalog").RequireAuthorization("admin");
        admin.MapGet("",(CatalogService service)=>service.Read(true));
        admin.MapPut("",(CatalogChange change,CatalogService service)=>service.Apply(change)?Results.NoContent():Results.Conflict());
    }
}
