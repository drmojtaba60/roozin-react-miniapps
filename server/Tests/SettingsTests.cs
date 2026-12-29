using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Xunit;

namespace Madar.Tests;

public sealed class SettingsTests : IDisposable
{
    readonly string file = Path.GetTempFileName();
    readonly SqliteSettings store;
    const string Url = "https://models.example/v1";
    readonly ProviderForm form = new(null, "Primary", Url, "test-token", ["model-a", "model-b"], "model-a", true);
    RuntimeSettings Read() => new(store, k => k == "Chat:SystemPrompt" ? "default" : null, [Url, "https://other.example"]);
    public SettingsTests()
    {
        store = new(file, value => Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(value)), value => System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(value)));
        store.Initialize();
    }

    [Fact]
    public void SelectionSurvivesEditsAndDisableNeverSwitchesProvider()
    {
        var settings = Read();
        var stale = Read();
        settings.Change(new(0, "save", Provider: form), 1);
        Assert.Throws<SettingsConflict>(() => stale.Change(new(0, "save", Provider: form), 2));
        var first = settings.Selected!;
        settings.Change(new(1, "save", Provider: form with { Name = "Other" }), 1);
        Assert.Equal(first.Id, Read().Selected!.Id);
        var second = settings.State.Providers.Last();
        settings.Change(new(2, "select", second.Id), 1);
        settings.Change(new(3, "save", Provider: form with { Id = second.Id, ApiKey = "", Model = "model-b" }), 1);
        Assert.Equal("test-token", Read().Selected!.Key);
        Assert.Equal("model-b", Read().Selected!.Model);
        settings.Change(new(4, "toggle", second.Id), 1);
        Assert.False(Read().Selected!.Enabled);
        Assert.Throws<InvalidInput>(() => settings.Change(new(5, "select", second.Id), 1));
        Assert.Throws<InvalidInput>(() => settings.Prepare(form with { Id = second.Id, BaseUrl = "https://other.example", ApiKey = "" }));
        var custom = form with { Id = second.Id, BaseUrl = "https://unlisted.example:8443/api/v1/", ApiKey = "new-token" };
        settings.Change(new(5, "save", Provider: custom), 1);
        Assert.Equal("https://unlisted.example:8443/api/v1", Read().Selected!.BaseUrl);
        Assert.Equal("new-token", Read().Selected!.Key);
        Assert.Throws<InvalidInput>(() => settings.Prepare(form with { Model = "unknown" }));
    }

    [Fact]
    public void TypedOverridesAndFallback()
    {
        var settings = Read();
        var entry = new Setting("Chat:SystemPrompt", "text", "custom");
        settings.Change(new(0, "set", Setting: entry), 2);
        Assert.Equal("custom", Read().Get("Chat:SystemPrompt"));
        settings.Change(new(1, "remove", Setting: entry), 2);
        Assert.Equal("default", Read().Get("Chat:SystemPrompt"));
        Assert.Throws<InvalidInput>(() => settings.Change(new(2, "set", Setting: new(" flag", "text", "value")), 1));
        Assert.Throws<InvalidInput>(() => settings.Change(new(2, "set", Setting: new("flag", "boolean", "12")), 1));
        settings.Change(new(2, "set", Setting: new("flag", "boolean", "false")), 1);
        Assert.Equal("false", Read().Get("FLAG"));
    }
    [Theory]
    [InlineData("http://models.example")]
    [InlineData("https://user@models.example")]
    [InlineData("https://models.example/?key=x")]
    [InlineData("https://models.example/v1#part")]
    [InlineData("https://localhost:5566")]
    [InlineData("https://127.0.0.1")]
    [InlineData("https://[::ffff:10.1.2.3]")]
    [InlineData("https://169.254.169.254")]
    public void RejectsUnsafeCustomUrls(string url) =>
        Assert.Throws<InvalidInput>(() => Read().Prepare(form with { BaseUrl = url }));

    public void Dispose()
    {
        using var db = new Microsoft.Data.Sqlite.SqliteConnection(new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        Microsoft.Data.Sqlite.SqliteConnection.ClearPool(db);
        File.Delete(file);
    }
}
