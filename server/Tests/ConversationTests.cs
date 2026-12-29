using Madar.Application;
using Madar.Infrastructure;
using Madar.Domain;
using Xunit;
using System.Net;
using System.Text.Json;

namespace Madar.Tests;

public sealed class ConversationTests : IDisposable
{
    readonly string file = Path.GetTempFileName();
    readonly SqliteChatLog log;
    public ConversationTests()
    {
        var users = new SqliteMembers(file);
        users.Initialize();
        users.Add("مینا", "one@example.test", "", "customer", "");
        users.Add("رضا", "two@example.test", "", "customer", "");
        log = new(file);
        log.Initialize();
    }

    [Fact]
    public void FiltersAreCombinedAndContextIsPrivate()
    {
        var thread = Guid.NewGuid();
        foreach (var member in new[] { 1, 2 })
        {
            for (int i = 0; i < 21; i++)
                log.Finish(log.Start(member, thread, $"سلام {i}", "test", i), $"result {i}", "ok");
        }
        var filter = new ChatFilter(null,null,null,null,null,1,null);
        Assert.Equal(21, log.Read(1,filter).Total);
        Assert.Single(log.Read(1,filter with { Page=2 }).Items);
        var match = log.Read(null,new("مینا","سلام","RESULT 1",10,11,1,null));
        Assert.Equal(1, Assert.Single(match.Items).MemberId);
        Assert.Empty(log.Read(2,filter with { User="مینا" }).Items);
        Assert.Empty(log.Read(null,filter with { Prompt="%" }).Items);
        var context = log.Context(1,thread);
        Assert.Equal(4,context.Count);
        Assert.Equal("سلام 17",context[0].Prompt);
        Assert.All(context,x=>Assert.Equal(1,x.MemberId));
        Assert.Empty(log.Context(1,Guid.NewGuid()));
    }
    private sealed class Stub : HttpMessageHandler
    {
        public bool Fail;
        public int Count;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage req,CancellationToken ct)
        {
            Assert.Equal("Bearer example", req.Headers.Authorization?.ToString());
            using var json=JsonDocument.Parse(await req.Content!.ReadAsStringAsync(ct));
            Count=json.RootElement.GetProperty("messages").GetArrayLength();
            return new(Fail ? HttpStatusCode.BadGateway : HttpStatusCode.OK)
            {
                Content=new StringContent("""{"choices":[{"message":{"role":"assistant","content":"پاسخ"}}]}""")
            };
        }
    }
    [Fact]
    public async Task PersistsSuccessAndFailureAndOnlySendsCompletedContext()
    {
        var stub=new Stub();
        using var client=new HttpClient(stub);
        var service=new Conversations(log,new ChatModel(client,"https://example.test/chat/completions","example","test"));
        var question=new ChatInput("پیام",Guid.NewGuid());
        var first=await service.Send(1,question,default);
        Assert.Equal("پاسخ",first.Answer);
        Assert.True(first.Finished>=first.Asked);
        Assert.Equal(2,stub.Count);
        stub.Fail=true;
        var failed=await service.Send(1,question,default);
        Assert.Equal("failed",failed.Status);
        Assert.Null(failed.Answer);
        Assert.Equal(4,stub.Count);
        Assert.Single(log.Context(1,question.Thread));
        Assert.Equal(2,log.Read(1,new(null,null,null,null,null,1,null)).Total);
        await Assert.ThrowsAsync<InvalidInput>(()=>service.Send(1,new(" ",question.Thread),default));
    }
    public void Dispose()
    {
        using var db = new Microsoft.Data.Sqlite.SqliteConnection(new Microsoft.Data.Sqlite.SqliteConnectionStringBuilder { DataSource=file, DefaultTimeout=5 }.ToString());
        Microsoft.Data.Sqlite.SqliteConnection.ClearPool(db);
        File.Delete(file);
    }
}
