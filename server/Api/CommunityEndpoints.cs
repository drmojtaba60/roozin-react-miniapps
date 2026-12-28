using System.Security.Claims;
using Madar.Application;
internal static class CommunityEndpoints
{
    public static void MapCommunity(this RouteGroupBuilder api)
    {
        static long Actor(ClaimsPrincipal p) => long.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
        api.MapGet("/community", (ICommunity db) => new { Reviews = db.Reviews(true), About = db.About(true) });
        var mine = api.MapGroup("/customer/review").RequireAuthorization("customer");
        mine.MapGet("", (ClaimsPrincipal user,ICommunity db) => db.Reviews(false,Actor(user)));
        mine.MapPut("", (ReviewInput input,ClaimsPrincipal user,Profiles profiles,ICommunity db) =>
        {
            db.Submit(profiles.Get(Actor(user)),input);
            return Results.NoContent();
        });
        var admin = api.MapGroup("/admin/community").RequireAuthorization("admin");
        admin.MapGet("", (ICommunity db) => new { Reviews = db.Reviews(false), About = db.About(false) });
        admin.MapPut("/reviews/{id:long}", (long id,int version,string state,ICommunity db) =>
            db.Moderate(id,version,state) ? Results.NoContent() : Results.Conflict());
        admin.MapPut("/about", (AboutPage page,ICommunity db) => db.Save(page) ? Results.NoContent() : Results.Conflict());
    }
}
