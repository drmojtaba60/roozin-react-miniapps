using System.Security.Claims;
using System.Text.Json;
using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.AspNetCore.DataProtection;

internal static class SettingsRoutes
{
    private static string[] Allowed(IConfiguration config) =>
        (config.GetSection("LLM:AllowedBases").Get<string[]>() ?? ["https://api.openai.com/v1", "https://api.groq.com/openai/v1", "https://openrouter.ai/api/v1", "https://api.deepseek.com/v1"])
        .Select(x => x.TrimEnd('/')).Distinct().ToArray();

    public static void AddRuntimeSettings(this IServiceCollection services, string file, bool demo)
    {
        services.AddDataProtection();
        services.AddHttpClient("custom-llm", client =>
        {
            client.Timeout = TimeSpan.FromSeconds(60);
            client.MaxResponseContentBufferSize = 1024 * 1024;
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            AllowAutoRedirect = false,
            UseCookies = false,
            UseProxy = false,
            PooledConnectionLifetime = TimeSpan.FromMinutes(5),
            ConnectCallback = ProviderConnection.Connect
        });
        services.AddSingleton<ISettingsStore>(sp =>
        {
            var protector = sp.GetRequiredService<IDataProtectionProvider>().CreateProtector("Madar.Runtime.v1." + demo);
            var store = new SqliteSettings(file, protector.Protect, protector.Unprotect);
            store.Initialize();
            return store;
        });
        services.AddScoped(sp =>
        {
            var cfg = sp.GetRequiredService<IConfiguration>();
            return new RuntimeSettings(sp.GetRequiredService<ISettingsStore>(), name => cfg["Runtime:" + name], Allowed(cfg));
        });
        services.AddScoped<IRuntimeSettings>(sp => sp.GetRequiredService<RuntimeSettings>());
        services.AddScoped<ILanguageModel>(sp =>
        {
            var settings = sp.GetRequiredService<RuntimeSettings>();
            var cfg = sp.GetRequiredService<IConfiguration>();
            var clientName = settings.Selected is { } active && !Allowed(cfg).Contains(active.BaseUrl) ? "custom-llm" : "llm";
            var http = sp.GetRequiredService<IHttpClientFactory>().CreateClient(clientName);
            var prompt = settings.Get("Chat:SystemPrompt");
            if (settings.Selected is { } p)
                return p.Enabled
                    ? new ChatModel(http, p.BaseUrl + "/chat/completions", p.Key, p.Model, prompt)
                    : new ChatModel(http, null, null, null);
            return new ChatModel(http, cfg["LLM:Endpoint"], cfg["LLM:ApiKey"], cfg["LLM:Model"], prompt);
        });
    }

    private static object View(RuntimeSettings service, IConfiguration cfg) => new
    {
        service.State.Version,
        service.State.Selected,
        allowed = Allowed(cfg),
        providers = service.State.Providers.Select(p => new { p.Id, p.Name, p.BaseUrl, p.Models, p.Model, p.Enabled }),
        settings = service.State.Settings.Select(s => new { s.Name, s.Kind, value = s.Kind == "secret" ? "" : s.Value })
    };

    public static void MapRuntimeSettings(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/admin/settings").RequireAuthorization("admin");
        group.MapGet("", (RuntimeSettings service, IConfiguration cfg) => View(service, cfg));
        group.MapPost("", (SettingsChange change, RuntimeSettings service, IConfiguration cfg, ClaimsPrincipal user) =>
        {
            try { service.Change(change, long.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!)); }
            catch (SettingsConflict) { return Results.Problem(statusCode: 409, detail: "تنظیمات تغییر کرده است. صفحه را بازخوانی کنید."); }
            return Results.Ok(View(service, cfg));
        });
        group.MapPost("/probe", Probe).RequireRateLimiting("chat");
    }
    private record ModelInfo(string? Id);
    private record ModelList(ModelInfo?[]? Data);
    private static async Task<IResult> Probe(ProviderForm input, bool discover, RuntimeSettings service, IHttpClientFactory factory, IConfiguration cfg, CancellationToken ct)
    {
        var provider = service.Prepare(input, discover);
        using var http = factory.CreateClient(Allowed(cfg).Contains(provider.BaseUrl) ? "llm" : "custom-llm");
        http.Timeout = TimeSpan.FromSeconds(25);
        var timer = System.Diagnostics.Stopwatch.StartNew();
        try
        {
            string[] models = [];
            if (discover)
            {
                using var request = new HttpRequestMessage(HttpMethod.Get, provider.BaseUrl + "/models");
                request.Headers.Authorization = new("Bearer", provider.Key);
                using var response = await http.SendAsync(request, ct);
                response.EnsureSuccessStatusCode();
                var result = await response.Content.ReadFromJsonAsync<ModelList>(ct);
                models = (result?.Data ?? []).Select(x => x?.Id).OfType<string>().Where(x => x.Length is > 0 and <= 200 && !x.Contains(provider.Key)).Distinct().Order().Take(2000).ToArray();
                if (models.Length == 0) throw new InvalidDataException();
            }
            else
            {
                var model = new ChatModel(http, provider.BaseUrl + "/chat/completions", provider.Key, provider.Model);
                await model.Reply([], "Reply with OK only.", ct);
            }
            return Results.Ok(new { models, ms = timer.ElapsedMilliseconds });
        }
        catch (Exception e) when (e is JsonException or InvalidDataException or HttpRequestException or OperationCanceledException)
        {
            var message = e switch
            {
                OperationCanceledException => "مهلت اتصال پایان یافت.",
                HttpRequestException { StatusCode: { } code } => $"پاسخ سرویس {(int)code} بود. کلید، دسترسی و مدل را بررسی کنید.",
                HttpRequestException => "اتصال به سرویس برقرار نشد.",
                _ => "پاسخ سازگار دریافت نشد. مدل را دستی وارد کنید."
            };
            return Results.Problem(statusCode: 422, detail: message);
        }
    }
}
