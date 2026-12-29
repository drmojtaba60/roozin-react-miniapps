using System.Security.Claims;
using System.Threading.RateLimiting;
using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);
bool demo = builder.Environment.IsDevelopment() && builder.Configuration.GetValue<bool>("DemoAccounts");
var directory = builder.Configuration["DataDirectory"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data");
Directory.CreateDirectory(directory);
var store = new SqliteMembers(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
store.Initialize();
var chats = new SqliteChatLog(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
chats.Initialize();
builder.Services.AddSingleton<IChatLog>(chats);
builder.Services.AddSingleton<ILanguageModel>(services =>
{
    var config = services.GetRequiredService<IConfiguration>().GetSection("LLM");
    var client = services.GetRequiredService<IHttpClientFactory>().CreateClient("llm");
    return new ChatModel(client, config["Endpoint"], config["ApiKey"], config["Model"]);
});
builder.Services.AddHttpClient("llm", client =>
{
    client.Timeout = TimeSpan.FromSeconds(60);
    client.MaxResponseContentBufferSize = 1024 * 1024;
}).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
{
    AllowAutoRedirect = false, UseCookies = false, PooledConnectionLifetime = TimeSpan.FromMinutes(5)
});
builder.Services.AddScoped<Conversations>();
var gallery = new SqliteGallery(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
gallery.Initialize(demo ? Path.Combine(builder.Environment.ContentRootPath, "../../public/views") : null);
builder.Services.AddSingleton<IGallery>(gallery);
var userFiles = new SqliteUserFiles(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
userFiles.Initialize();
builder.Services.AddSingleton<IUserFiles>(userFiles);
var homeSlides = new SqliteHomeSlides(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
homeSlides.Initialize(demo);
builder.Services.AddSingleton<IHomeSlides>(homeSlides);
var community = new SqliteCommunity(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
community.Initialize(demo);
builder.Services.RegisterCatalog(directory, demo);
builder.Services.RegisterSupport(directory, demo);
builder.Services.AddSingleton<ICommunity>(community);
var hasher = new PasswordHasher<string>();
if (demo)
{
    string[] names = ["سارا نوری", "امیر راد", "مینا پارسا", "مهرداد زمانی", "نرگس حسینی", "مانی کاظمی", "بهار احمدی", "نیما کریمی", "پریسا ستاری", "علی بهرامی"];
    string[] cities = ["تهران", "شیراز", "تبریز", "رشت", "اصفهان"];
    for (int i = 0; i < names.Length; i++) store.Add(names[i], $"member{i + 1}@example.test", cities[i % 5], i == 1 ? "admin" : "customer", "");
}
else
{
    foreach (var account in builder.Configuration.GetSection("Bootstrap").GetChildren())
    {
        var email = account["Email"]!;
        var role = account["Role"]!;
        var password = account["Password"]!;
        if (string.IsNullOrWhiteSpace(email) || role is not ("admin" or "customer") || password?.Length is null or < 14)
            throw new InvalidOperationException("Invalid bootstrap account.");
        if (store.Account(email) == null) store.Add(account["Name"] ?? email, email, "", role, hasher.HashPassword(email, password));
    }
}
var appointments = new SqliteAppointments(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
appointments.Initialize(demo);
var personalEvents = new SqliteAppointments(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"), true);
var teams = new SqliteTeams(Path.Combine(directory, demo ? "demo.sqlite" : "madar.sqlite"));
teams.Initialize(demo);
builder.Services.AddSingleton<ITeamStore>(teams);
builder.Services.AddScoped<Teams>();
builder.Services.AddSingleton<IMembers>(store);
builder.Services.AddSingleton<IPhotoProcessor, PhotoProcessor>();
builder.Services.AddScoped<Profiles>();
builder.Services.AddProblemDetails();
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = Profiles.Limit + 65536);
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("chat", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit = 12, Window = TimeSpan.FromMinutes(1) }));
    o.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
});
var auth = builder.Services.AddAuthentication();
var roles = new[] { "customer", "admin" };
foreach (var role in roles)
{
    auth.AddCookie(role, o =>
    {
        o.Cookie.Name = $"madar.{(demo ? "demo" : "secure")}.{role}";
        o.Cookie.Path = "/api";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        o.Cookie.SecurePolicy = demo ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        o.ExpireTimeSpan = TimeSpan.FromHours(4);
        o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
        o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = 403; return Task.CompletedTask; };
    });
}
builder.Services.AddAuthorization(o =>
{
    foreach (var role in roles) o.AddPolicy(role, p => p.AddAuthenticationSchemes(role).RequireAuthenticatedUser().RequireRole(role));
});
var app = builder.Build();
app.UseExceptionHandler();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers.CacheControl = "private, no-store";
    ctx.Response.Headers.XContentTypeOptions = "nosniff";
    if (!HttpMethods.IsGet(ctx.Request.Method) && ctx.Request.Headers["X-Madar"] != "1")
    {
        ctx.Response.StatusCode = 403; return;
    }
    try { await next(); }
    catch (Exception e) when (e is InvalidInput or StaleProfile or GalleryConflict or ScheduleConflict or TeamConflict or TeamDenied or KeyNotFoundException or InvalidDataException or BadHttpRequestException)
    {
        var status = e switch { StaleProfile or GalleryConflict or ScheduleConflict or TeamConflict => 409, TeamDenied => 403, KeyNotFoundException => 404, BadHttpRequestException bad => bad.StatusCode, _ => 400 };
        await Results.Problem(statusCode: status, detail: e is InvalidInput or StaleProfile or GalleryConflict or ScheduleConflict or TeamConflict or TeamDenied ? e.Message : "درخواست معتبر نیست.").ExecuteAsync(ctx);
    }
});
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
var api = app.MapGroup("/api/v1");
api.MapGet("/health", () => Results.Ok(new { status = "ok", demo }));
foreach (var role in roles)
{
    var group = api.MapGroup("/" + role);
    var chat = group.MapGroup("/chat").RequireAuthorization(role);
    chat.MapGet("/status", (ILanguageModel model) => new { ready = model.Ready, model = model.Name });
    chat.MapPost("/send", async (ChatInput input, ClaimsPrincipal user, Conversations service, ILanguageModel model, CancellationToken token) =>
    {
        if (!model.Ready) return Results.StatusCode(503);
        return Results.Ok(await service.Send(Id(user), input, token));
    }).RequireRateLimiting("chat");
    chat.MapPost("/history", (ChatFilter filter, ClaimsPrincipal user, IChatLog log) =>
    {
        if (filter.Page < 1 || filter.From >= filter.Until || filter.Prompt?.Length > 300 ||
            filter.Answer?.Length > 300 || filter.User?.Length > 150) return Results.BadRequest();
        return Results.Ok(log.Read(Id(user), filter with { User = null }));
    });
    group.MapUserFiles(role);
    var projects = group.MapGroup("/projects").RequireAuthorization(role);
    projects.MapGet("", (ClaimsPrincipal user, Teams service) => service.List(Id(user), role == "admin"));
    projects.MapGet("/{id:long}/members/{memberId:long}/avatar", (long id, long memberId, ClaimsPrincipal user, Teams service) =>
        service.Avatar(Id(user), role == "admin", id, memberId) is byte[] photo ? Results.File(photo, "image/jpeg") : Results.NotFound());
    projects.MapPost("", (ProjectName input, ClaimsPrincipal user, Teams service) => Results.Ok(service.Create(Id(user), input.Name)));
    projects.MapPut("/{id:long}", (long id, ProjectCommand command, ClaimsPrincipal user, Teams service) =>
    {
        service.Apply(Id(user), role == "admin", id, command);
        return Results.NoContent();
    });
    foreach (var (path, db) in new (string, IAppointments)[] { ("/appointments", appointments), ("/events", personalEvents) })
    {
        var calendar = group.MapGroup(path).RequireAuthorization(role);
        calendar.MapGet("", (DateOnly from, DateOnly until, ClaimsPrincipal user) => db.List(Id(user), from, until));
        calendar.MapPost("", (AppointmentInput input, ClaimsPrincipal user) => db.Save(Id(user), input));
        calendar.MapPut("/{id:long}", (long id, int version, AppointmentInput input, ClaimsPrincipal user) => db.Save(Id(user), input, id, version));
        calendar.MapDelete("/{id:long}", (long id, int version, ClaimsPrincipal user) => { db.Delete(Id(user), id, version); return Results.NoContent(); });
    }
    var pictures = group.MapGroup("/gallery").RequireAuthorization(role);
    pictures.MapGet("", ([AsParameters] GalleryQuery query, IGallery db) => db.Search(query));
    pictures.MapGet("/{id:long}", (long id, bool? thumb, IGallery db) =>
        db.File(id, thumb == true) is byte[] data ? Results.File(data, "image/webp") : Results.NotFound());
    if (role == "admin")
    {
        pictures.MapPost("", async (HttpRequest request, IGallery db, CancellationToken ct) =>
        {
            if (!request.HasFormContentType) return Results.StatusCode(415);
            var form = await request.ReadFormAsync(ct);
            if (form.Files.Count != 1 || form.Files["image"] is not IFormFile image) return Results.BadRequest();
            if (image.Length > Profiles.Limit) return Results.StatusCode(413);
            using var stream = new MemoryStream();
            await image.CopyToAsync(stream, ct);
            return Results.Ok(db.Add(new Caption(form["name"].ToString(), form["category"].ToString(), form["description"].ToString()), stream.ToArray()));
        });
        pictures.MapPut("/{id:long}", (long id, int version, Caption input, IGallery db) => db.Edit(id, version, input));
        pictures.MapDelete("/{id:long}", (long id, int version, IGallery db) => { db.Delete(id, version); return Results.NoContent(); });
    }
    group.MapPost("/login", async (HttpContext ctx, Login request) =>
    {
        var local = demo && request.Demo && ctx.Connection.RemoteIpAddress is { } ip && System.Net.IPAddress.IsLoopback(ip);
        var account = store.Account(local ? (role == "admin" ? "member2@example.test" : "member1@example.test") : request.Email?.Trim() ?? "");
        if (account == null || account.Member.Role != role || (!local && (account.Hash.Length == 0 || string.IsNullOrEmpty(request.Password) || hasher.VerifyHashedPassword(account.Member.Email, account.Hash, request.Password) == PasswordVerificationResult.Failed))) return Results.Unauthorized();
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, account.Member.Id.ToString()), new Claim(ClaimTypes.Role, role)], role);
        await ctx.SignInAsync(role, new ClaimsPrincipal(identity));
        return Results.Ok(account.Member);
    }).RequireRateLimiting("login");
    group.MapPost("/logout", async (HttpContext ctx) => { await ctx.SignOutAsync(role); return Results.NoContent(); }).RequireAuthorization(role);
    group.MapGet("/me", (ClaimsPrincipal user, Profiles service) => service.Get(Id(user))).RequireAuthorization(role);
    group.MapGet("/avatars/{id:long}", (long id, ClaimsPrincipal user, IMembers members) =>
    {
        if (role != "admin" && id != Id(user)) return Results.NotFound();
        return members.Photo(id) is byte[] photo ? Results.File(photo, "image/jpeg") : Results.NotFound();
    }).RequireAuthorization(role);
}
var me = api.MapGroup("/customer/me").RequireAuthorization("customer");
me.MapPut("", (ProfileInput input, ClaimsPrincipal user, Profiles service) => service.Update(Id(user), input.Version, input.Name, input.City));
me.MapDelete("/avatar", (int version, ClaimsPrincipal user, Profiles service) => service.DeletePhoto(Id(user), version));
me.MapPost("/avatar", async (int version, HttpRequest request, ClaimsPrincipal user, Profiles service, CancellationToken ct) =>
{
    if (!request.HasFormContentType) return Results.StatusCode(415);
    var form = await request.ReadFormAsync(ct);
    if (form.Files.Count != 1 || form.Files["avatar"] is not IFormFile photo || photo.ContentType != "image/jpeg") return Results.StatusCode(415);
    if (photo.Length > Profiles.Limit) return Results.StatusCode(413);
    using var stream = new MemoryStream();
    await photo.CopyToAsync(stream, ct);
    return Results.Ok(service.SetPhoto(Id(user), version, stream.ToArray()));
});
api.MapPost("/assistant", (ChatQuestion input, CatalogService catalog, ISupport support) =>
    Assistant.Respond(input, catalog.Read(false), support.Read(false)));
api.MapCatalog();
api.MapPost("/admin/chat/audit", (ChatFilter filter, IChatLog log) =>
{
    if (filter.Page < 1 || filter.From >= filter.Until || filter.Prompt?.Length > 300 ||
        filter.Answer?.Length > 300 || filter.User?.Length > 150) return Results.BadRequest();
    return Results.Ok(log.Read(null, filter));
}).RequireAuthorization("admin");
api.MapSupport();
api.MapCommunity();
var slidesAdmin = api.MapGroup("/admin/slides").RequireAuthorization("admin");
slidesAdmin.MapGet("", (IHomeSlides db) => db.Read());
slidesAdmin.MapPut("", (SlideDeck deck, IHomeSlides db) =>
{
    try { db.Save(deck); return Results.NoContent(); }
    catch (SlideConflict e) { return Results.Problem(statusCode: 409, detail: e.Message); }
});
foreach (var panel in new[] { "customer", "pwa" })
{
    var published = api.MapGroup("/home/" + panel + "/slides");
    published.MapGet("", (IHomeSlides db) => db.Read(panel));
    published.MapGet("/{id:long}", (long id, IHomeSlides db) =>
        db.PublishedImage(panel, id) is byte[] data ? Results.File(data, "image/webp") : Results.NotFound());
}
var admin = api.MapGroup("/admin/users").RequireAuthorization("admin");
admin.MapGet("", (string? q, int? page, int? size, Profiles service) => service.Search(q, page ?? 1, size ?? 12));
admin.MapGet("/{id:long}", (long id, Profiles service) => service.Get(id));
if (app.Environment.WebRootFileProvider.GetFileInfo("customer/index.html").Exists)
{
    app.UseStaticFiles();
    app.MapGet("/", () => Results.Redirect("/customer/"));
    foreach (var panel in new[] { "customer", "admin", "pwa" })
    {
        app.MapGet("/" + panel, () => Results.File(Path.Combine(app.Environment.WebRootPath, panel, "index.html"), "text/html"));
        app.MapFallbackToFile("/" + panel + "/{*path:nonfile}", panel + "/index.html");
    }
}
app.Run();
static long Id(ClaimsPrincipal p) => long.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
record Login(string? Email, string? Password, bool Demo = false);
record ProfileInput(string Name, string City, int Version);
record ProjectName(string Name);
