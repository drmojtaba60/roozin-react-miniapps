using Madar.Application;
using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;

public sealed class TeamTests : IDisposable
{
    readonly string file = Path.Combine(Path.GetTempPath(), Guid.NewGuid() + ".sqlite");
    readonly SqliteTeams db;
    readonly Teams service;
    readonly long project;
    readonly WorkInput task = new("تست", "شرح", "normal", null, 2, "todo");
    public TeamTests()
    {
        var people = new SqliteMembers(file); people.Initialize();
        foreach (var i in new[] { 1, 2, 3 }) people.Add("user" + i, $"{i}@example.test", "", "customer", "");
        db = new(file); db.Initialize(); service = new(db, people);
        project = service.Create(1, "تیم");
    }
    void Assign()
    {
        service.Apply(1, false, project, new(1, "invite", Email: "2@example.test"));
        service.Apply(1, false, project, new(2, "save", Input: task));
    }
    [Fact]
    public void Permissions()
    {
        Assert.Throws<InvalidInput>(() => service.Apply(1, false, project, new(1, "save", Input: task)));
        Assign();
        Assert.Empty(service.List(3, false)); Assert.Single(service.List(3, true));
        var id = Assert.Single(service.List(2, false)).Tasks.Single().Id;
        Assert.Throws<TeamDenied>(() => service.Apply(2, false, project, new(3, "remove", TaskId: id)));
        Assert.Throws<TeamDenied>(() => service.Apply(3, false, project, new(3, "move", TaskId: id, Stage: "done")));
        Assert.Throws<InvalidInput>(() => service.Apply(1, false, project, new(3, "exclude", Member: 2)));
        service.Apply(2, false, project, new(3, "move", TaskId: id, Stage: "done"));
        Assert.Equal("done", db.Load(project).Tasks.Single().Data.Stage);
        Assert.Throws<TeamConflict>(() => service.Apply(1, false, project, new(3, "delete")));
    }
    [Fact]
    public void MemberOrderIsVersionedAndRestricted()
    {
        Assign();
        ProjectCommand move = new(3, "orderMember", Member: 2, Position: 0);
        Assert.Throws<TeamDenied>(() => service.Apply(2, false, project, move));
        Assert.Throws<InvalidInput>(() => service.Apply(1, false, project, move with { Member = 3 }));
        Assert.Throws<InvalidInput>(() => service.Apply(1, false, project, move with { Position = 2 }));
        service.Apply(1, false, project, move);
        Assert.Equal(new long[] { 2, 1 }, service.List(2, false).Single().Members.Select(m => m.Id));
        Assert.Throws<TeamConflict>(() => service.Apply(1, false, project, move));
        service.Apply(3, true, project, move with { Version = 4, Position = 1 });
        var saved = db.Load(project);
        Assert.Equal(new long[] { 1, 2 }, saved.Members);
        Assert.Equal(1, saved.Owner);
        Assert.Equal(2, saved.Tasks.Single().Data.Assignee);
    }
    [Fact]
    public void ReorderAndTransfer()
    {
        Assign();
        service.Apply(1, false, project, new(3, "save", Input: task with { Assignee = null }));
        var tasks = db.Load(project).Tasks;
        var id = tasks[1].Id;
        Assert.Throws<TeamDenied>(() => service.Apply(2, false, project, new(4, "move", TaskId: id, Stage: "done")));
        service.Apply(1, false, project, new(4, "move", TaskId: id, Stage: "todo", Before: tasks[0].Id));
        Assert.Equal(id, db.Load(project).Tasks[0].Id);
        var target = service.Create(1, "هدف");
        Assert.Throws<InvalidInput>(() => service.Apply(1, false, project, new(5, "transfer", TaskId: tasks[0].Id, Destination: target, DestinationVersion: 1)));
        service.Apply(1, false, project, new(5, "transfer", TaskId: id, Destination: target, DestinationVersion: 1));
        Assert.Single(db.Load(project).Tasks); Assert.Equal(id, db.Load(target).Tasks.Single().Id);
    }
    [Fact]
    public void ConcurrentTransferRollsBack()
    {
        Assign(); var source = db.Load(project);
        var target = db.Load(service.Create(1, "هدف"));
        db.Commit(target);
        Assert.Throws<TeamConflict>(() => db.Commit(source, target));
        Assert.Equal(source.Version, db.Load(project).Version);
    }
    public void Dispose()
    {
        using var connection = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        SqliteConnection.ClearPool(connection); File.Delete(file);
    }
}
