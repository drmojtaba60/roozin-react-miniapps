using Madar.Domain;
using Madar.Infrastructure;
using Microsoft.Data.Sqlite;
using Xunit;
namespace Madar.Tests;

public sealed class AppointmentTests : IDisposable
{
    readonly string file = Path.Combine(Path.GetTempPath(), Guid.NewGuid() + ".sqlite");
    readonly SqliteAppointments db;
    readonly AppointmentInput input = new(new(2026, 3, 21), 600, 660, "تست", "work", "", "");
    public AppointmentTests() { db = new(file); db.Initialize(); }
    [Fact]
    public void AdjacentMeetingsAndIsolation()
    {
        var row = db.Save(1, input);
        db.Save(1, input with { Start = 660, End = 690 });
        db.Save(2, input);
        Assert.Throws<ScheduleConflict>(() => db.Save(1, input with { Start = 580, End = 601 }));
        Assert.Throws<ScheduleConflict>(() => db.Delete(2, row.Id, 1));
        Assert.Equal(2, db.List(1, input.Day, input.Day.AddDays(1)).Count);
        Assert.Single(db.List(2, input.Day, input.Day.AddDays(1)));
    }
    [Fact]
    public void RescheduleAndDelete()
    {
        var row = db.Save(1, input);
        var moved = db.Save(1, input with { Day = input.Day.AddDays(1) }, row.Id, 1);
        Assert.Empty(db.List(1, input.Day, input.Day.AddDays(1)));
        Assert.Throws<ScheduleConflict>(() => db.Save(1, input, row.Id, 1));
        Assert.Throws<ScheduleConflict>(() => db.Delete(1, row.Id, 1));
        db.Delete(1, moved.Id, moved.Version);
        Assert.Empty(db.List(1, input.Day, input.Day.AddDays(2)));
    }
    [Fact]
    public void ValidateInput()
    {
        Assert.Throws<InvalidInput>(() => db.Save(1, input with { End = 590 }));
        Assert.Throws<InvalidInput>(() => db.Save(1, input with { Title = " " }));
        Assert.Throws<InvalidInput>(() => db.List(1, input.Day, input.Day.AddDays(50)));
    }
    [Fact]
    public void PersonalEventsCanOverlapAndStaySeparate()
    {
        var events = new SqliteAppointments(file, true);
        var allDay = input with { Start = 0, End = 1440 };
        var row = events.Save(1, allDay);
        events.Save(1, input);
        db.Save(1, input);
        Assert.Throws<InvalidInput>(() => db.Save(1, allDay));
        Assert.Throws<ScheduleConflict>(() => db.Delete(1, row.Id, 1));
        Assert.Equal(2, events.List(1, input.Day, input.Day.AddDays(1)).Count);
        Assert.Single(db.List(1, input.Day, input.Day.AddDays(1)));
    }
    public void Dispose()
    {
        using var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        SqliteConnection.ClearPool(db); File.Delete(file);
    }
}
