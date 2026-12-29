namespace Madar.Application;

public record ChatInput(string? Prompt, Guid Thread);
public record Exchange(long Id, long MemberId, string Name, Guid Thread, long Asked, string Prompt,
    string Model, string? Answer, long? Finished, string Status);
public record ChatFilter(string? User, string? Prompt, string? Answer, long? From, long? Until, int Page, Guid? Thread);
public record ChatPage(List<Exchange> Items, int Total);
public interface IChatLog
{
    long Start(long member, Guid thread, string prompt, string model, long at);
    Exchange Finish(long id, string? answer, string status);
    ChatPage Read(long? owner, ChatFilter filter);
    List<Exchange> Context(long owner, Guid thread);
}
public interface ILanguageModel
{
    string Name { get; }
    bool Ready { get; }
    Task<string> Reply(List<Exchange> context, string prompt, CancellationToken token);
}
public sealed class Conversations(IChatLog log, ILanguageModel model)
{
    public async Task<Exchange> Send(long member, ChatInput input, CancellationToken token)
    {
        if (input.Thread == Guid.Empty || string.IsNullOrWhiteSpace(input.Prompt) || input.Prompt.Length > 4000)
            throw new Madar.Domain.InvalidInput("متن پیام باید بین ۱ تا ۴۰۰۰ نویسه باشد.");
        if (!model.Ready) throw new InvalidOperationException("Model unavailable");
        var prompt = input.Prompt.Trim();
        var context = log.Context(member, input.Thread);
        var id = log.Start(member, input.Thread, prompt, model.Name, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
        string answer;
        try { answer = await model.Reply(context, prompt, token); }
        catch (OperationCanceledException) { return log.Finish(id, null, token.IsCancellationRequested ? "cancelled" : "timeout"); }
        catch (Exception ex) when (ex is HttpRequestException or System.Text.Json.JsonException or InvalidDataException)
        { return log.Finish(id, null, "failed"); }
        return log.Finish(id, answer, "ok");
    }
}
