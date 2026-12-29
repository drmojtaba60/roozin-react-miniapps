using Madar.Domain;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Madar.Application;

public record Provider(Guid Id, string Name, string BaseUrl, string Key, string[] Models, string Model, bool Enabled);
public record Setting(string Name, string Kind, string Value);
public record SettingsState(int Version, Guid? Selected, Provider[] Providers, Setting[] Settings);
public record ProviderForm(Guid? Id, string Name, string BaseUrl, string? ApiKey, string[] Models, string Model, bool Enabled);
public record SettingsChange(int Version, string Action, Guid? Id = null, ProviderForm? Provider = null, Setting? Setting = null);
public sealed class SettingsConflict : Exception;
public interface ISettingsStore
{
    SettingsState Load();
    void Save(SettingsState state, long actor);
}
public interface IRuntimeSettings
{
    string? Get(string name);
}
public sealed class RuntimeSettings(ISettingsStore store, Func<string, string?> fallback, string[] allowed) : IRuntimeSettings
{
    public SettingsState State { get; private set; } = store.Load();
    public string? Get(string name) => State.Settings.FirstOrDefault(x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase))?.Value ?? fallback(name);
    public Provider? Selected => State.Providers.SingleOrDefault(p => p.Id == State.Selected);

    public Provider Prepare(ProviderForm input, bool discover = false)
    {
        var old = input.Id is null ? null : State.Providers.SingleOrDefault(p => p.Id == input.Id) ?? throw new KeyNotFoundException();
        var url = input.BaseUrl?.Trim().TrimEnd('/');
        if (string.IsNullOrEmpty(url) || !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != "https" ||
            uri.UserInfo != "" || uri.Query != "" || uri.Fragment != "" || !allowed.Contains(url))
            throw new InvalidInput("آدرس پایه باید در فهرست مجاز سرور باشد.");
        var key = string.IsNullOrWhiteSpace(input.ApiKey) ? old?.BaseUrl == url ? old.Key : null : input.ApiKey.Trim();
        if (string.IsNullOrEmpty(key) || key.Length > 4096 || key.Any(c => c < '!' || c > '~'))
            throw new InvalidInput("کلید معتبر لازم است. هنگام تغییر آدرس، کلید را دوباره وارد کنید.");
        var models = (input.Models ?? []).Select(m => m?.Trim() ?? "").Distinct().ToArray();
        if (string.IsNullOrWhiteSpace(input.Name) || input.Name.Length > 80 || models.Length > 100 ||
            models.Any(m => m.Length is 0 or > 200 || m.Any(char.IsControl)) || (!discover && !models.Contains(input.Model)))
            throw new InvalidInput("نام سرویس و یک مدل از فهرست مدل‌ها را مشخص کنید.");
        return new(old?.Id ?? Guid.NewGuid(), input.Name.Trim(), url, key, models, input.Model, input.Enabled);
    }

    public void Change(SettingsChange input, long actor)
    {
        if (input.Version != State.Version) throw new SettingsConflict();
        var next = State;
        switch (input.Action)
        {
            case "save" when input.Provider != null:
                var p = Prepare(input.Provider);
                if (State.Providers.Length >= 100 && input.Provider.Id == null) throw new InvalidInput("حداکثر ۱۰۰ سرویس مجاز است.");
                next = State with { Providers = [.. State.Providers.Where(x => x.Id != p.Id), p], Selected = State.Selected ?? p.Id };
                break;
            case "select":
                if (!State.Providers.Any(x => x.Id == input.Id && x.Enabled)) throw new InvalidInput("ابتدا سرویس را فعال کنید.");
                next = State with { Selected = input.Id };
                break;
            case "toggle":
                if (!State.Providers.Any(x => x.Id == input.Id)) throw new KeyNotFoundException();
                next = State with { Providers = State.Providers.Select(x => x.Id == input.Id ? x with { Enabled = !x.Enabled } : x).ToArray() };
                break;
            case "set" or "remove" when input.Setting is { } s:
                if (s.Name is null || !Regex.IsMatch(s.Name, @"\A[A-Za-z][A-Za-z0-9_.-]*(?::[A-Za-z0-9_.-]+)*\z") || s.Name.Length > 120)
                    throw new InvalidInput("نام کلید معتبر نیست.");
                var rest = State.Settings.Where(x => !string.Equals(x.Name, s.Name, StringComparison.OrdinalIgnoreCase)).ToList();
                if (input.Action == "set")
                {
                    if (s.Value is null || s.Value.Length is 0 or > 16000 || rest.Count >= 500) throw new InvalidInput("مقدار یا تعداد تنظیمات معتبر نیست.");
                    if (s.Kind is not ("text" or "secret" or "number" or "boolean" or "json")) throw new InvalidInput("نوع ناشناخته است.");
                    if (s.Kind is "json" or "number" or "boolean")
                    {
                        try
                        {
                            using var doc = JsonDocument.Parse(s.Value);
                            var kind = doc.RootElement.ValueKind;
                            if (s.Kind == "number" && kind != JsonValueKind.Number || s.Kind == "boolean" && kind is not (JsonValueKind.True or JsonValueKind.False)) throw new JsonException();
                        }
                        catch (JsonException) { throw new InvalidInput("مقدار با نوع انتخابی سازگار نیست."); }
                    }
                    if (s.Name.Equals("Chat:SystemPrompt", StringComparison.OrdinalIgnoreCase) && (s.Kind != "text" || s.Value.Length > 2000))
                        throw new InvalidInput("دستور مدل باید متن عادی تا ۲۰۰۰ نویسه باشد.");
                    rest.Add(s);
                }
                next = State with { Settings = rest.ToArray() };
                break;
            default: throw new InvalidInput("عملیات نامعتبر است.");
        }
        next = next with { Version = State.Version + 1 };
        store.Save(next, actor);
        State = next;
    }
}
