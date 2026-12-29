using System.Net.Http.Json;
using System.Text.Json;
using Madar.Application;

namespace Madar.Infrastructure;

public sealed class ChatModel(HttpClient http, string? endpoint, string? key, string? name, string? instruction=null) : ILanguageModel
{
    public string Name { get; } = name?.Trim() ?? "";
    public bool Ready => Uri.TryCreate(endpoint, UriKind.Absolute, out var uri)
        && uri.Scheme == "https" && uri.UserInfo == "" && !string.IsNullOrWhiteSpace(key)
        && !key.Any(char.IsWhiteSpace) && Name.Length > 0;
    private record Message(string Role, string Content);
    private record Choice(Message? Message);
    private record Completion(Choice?[]? Choices);

    public async Task<string> Reply(List<Exchange> context, string prompt, CancellationToken token)
    {
        if (!Ready) throw new InvalidOperationException();
        var messages = new List<Message> { new("system", instruction ?? "دستیار مدار هستی. به زبان کاربر پاسخ بده. به اطلاعات خصوصی، سفارش‌ها و موجودی زنده دسترسی نداری. اطلاعات محرمانه درخواست نکن.") };
        foreach (var turn in context)
        {
            messages.Add(new("user", turn.Prompt));
            messages.Add(new("assistant", turn.Answer!));
        }
        messages.Add(new("user", prompt));
        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = JsonContent.Create(new { model = Name, messages, stream = false })
        };
        request.Headers.Authorization = new("Bearer", key);
        using var response = await http.SendAsync(request, token);
        response.EnsureSuccessStatusCode();
        var data = await response.Content.ReadFromJsonAsync<Completion>(token);
        var text = data?.Choices?.FirstOrDefault()?.Message?.Content;
        if (string.IsNullOrWhiteSpace(text) || text.Length > 32000) throw new InvalidDataException();
        return text;
    }
}
