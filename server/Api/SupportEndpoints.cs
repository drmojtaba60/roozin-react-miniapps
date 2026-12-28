using System.Security.Claims;
using Madar.Application;
using Madar.Infrastructure;
internal static class SupportEndpoints
{
    public static void RegisterSupport(this IServiceCollection services,string directory,bool demo)
    {
        var support=new SqliteSupport(Path.Combine(directory,demo?"demo.sqlite":"madar.sqlite"));
        support.Initialize(demo);
        services.AddSingleton<ISupport>(support);
    }
    public static void MapSupport(this RouteGroupBuilder api)
    {
        static long Actor(ClaimsPrincipal p)=>long.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
        api.MapGet("/support",(ISupport db)=>db.Read(false));
        var user=api.MapGroup("/customer/support").RequireAuthorization("customer");
        user.MapGet("/messages",(ClaimsPrincipal actor,ISupport db)=>db.Inbox(Actor(actor)));
        user.MapPost("/messages",(ClaimsPrincipal actor,Profiles profiles,ISupport db,Inquiry input)=>Results.Ok(db.Send(profiles.Get(Actor(actor)),input)));
        var admin=api.MapGroup("/admin/support").RequireAuthorization("admin");
        admin.MapGet("",(ISupport db)=>db.Read(true));
        admin.MapPut("",(SupportPage page,ISupport db)=>db.Save(page)?Results.NoContent():Results.Conflict());
        admin.MapGet("/messages",(ISupport db)=>db.Inbox(null));
        admin.MapPut("/messages/{id:long}",(long id,AnswerInput input,ISupport db)=>db.Answer(id,input)?Results.NoContent():Results.Conflict());
        admin.MapDelete("/messages/{id:long}",(long id,int version,ISupport db)=>db.Delete(id,version)?Results.NoContent():Results.Conflict());
    }
}
