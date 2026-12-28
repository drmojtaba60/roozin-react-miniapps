using System.Security.Claims;
using Madar.Application;
using Microsoft.AspNetCore.Http.Features;

internal static class FileEndpoints
{
    public static void MapUserFiles(this RouteGroupBuilder group, string role)
    {
        static long Owner(ClaimsPrincipal user) => long.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var files = group.MapGroup("/files").RequireAuthorization(role);
        files.MapGet("", (ClaimsPrincipal user, IUserFiles db) => db.List(Owner(user)));
        files.MapPut("/{id:guid}", async (Guid id, string name, HttpContext ctx, IUserFiles db, CancellationToken ct) =>
        {
            if (ctx.Request.ContentLength is not long length) return Results.StatusCode(411);
            if (length > FileRules.Limit) return Results.StatusCode(413);
            FileRules.Check(id, name, length);
            var limit = ctx.Features.Get<IHttpMaxRequestBodySizeFeature>();
            if (limit is { IsReadOnly: false }) limit.MaxRequestBodySize = FileRules.Limit;
            var bytes = new byte[(int)length];
            await ctx.Request.Body.ReadExactlyAsync(bytes, ct);
            ct.ThrowIfCancellationRequested();
            return Results.Ok(db.Save(Owner(ctx.User), id, name, bytes));
        });
        files.MapGet("/{id:guid}", (Guid id, ClaimsPrincipal user, IUserFiles db) =>
        {
            var file = db.Read(Owner(user), id);
            return Results.File(file.Bytes, "application/octet-stream", file.Name);
        });
        files.MapDelete("/{id:guid}", (Guid id, ClaimsPrincipal user, IUserFiles db) =>
        {
            db.Delete(Owner(user), id);
            return Results.NoContent();
        });
    }
}
