using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;

namespace Madar.Infrastructure;

public sealed class SqliteAppointments(string file, bool personal = false) : IAppointments
{
    const string Stale = "این مورد تغییر کرده یا حذف شده است. فهرست را تازه کنید.";
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        db.Open();
        return db;
    }
    public void Initialize(bool demo = false)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT count(*) FROM sqlite_master WHERE type='table' AND name='Appointments'";
        var first = (long)cmd.ExecuteScalar()! == 0;
        cmd.CommandText = """
            CREATE TABLE IF NOT EXISTS Appointments(
                Id INTEGER PRIMARY KEY AUTOINCREMENT, Owner INTEGER NOT NULL,
                Day INTEGER NOT NULL, Start INTEGER NOT NULL, Finish INTEGER NOT NULL,
                Title TEXT NOT NULL, Kind TEXT NOT NULL, Place TEXT NOT NULL, Notes TEXT NOT NULL,
                Personal INTEGER NOT NULL DEFAULT 0, Version INTEGER NOT NULL DEFAULT 1
            );
            CREATE INDEX IF NOT EXISTS Schedule ON Appointments(Owner,Day,Start);
            """;
        cmd.ExecuteNonQuery();
        if (!demo || !first) return;
        var today = DateOnly.FromDateTime(DateTime.Today);
        foreach (var email in new[] { "member1@example.test", "member2@example.test" })
        {
            cmd.CommandText = "SELECT Id FROM Members WHERE Email=$email";
            cmd.Parameters.Clear();
            cmd.Parameters.AddWithValue("$email", email);
            if (cmd.ExecuteScalar() is not long owner) continue;
            var events = new SqliteAppointments(file, true);
            events.Save(owner, new(today, 0, 1440, "روز خانواده", "personal", "", "رویداد نمونه"));
            events.Save(owner, new(today.AddDays(3), 1020, 1080, "تمرین شنا", "health", "استخر", "رویداد نمونه"));
            events.Save(owner, new(today.AddDays(-2), 660, 720, "کارگاه عکاسی", "online", "", "رویداد نمونه"));
            foreach (var (offset, start, title, kind, place) in new[]{
                (-4,600,"مرور برنامهٔ ماه","work","دفتر مرکزی"),
                (-1,960,"تمرین گروهی","personal","باشگاه"),
                (0,540,"جلسهٔ طراحی محصول","work","اتاق آبی"),
                (0,870,"گفت‌وگو با مشتری","online","تماس تصویری"),
                (2,660,"معاینه سالانه","health","درمانگاه"),
                (5,1020,"دیدار دوستان","personal","کافه باغ"),
                (9,600,"ارائهٔ نسخهٔ جدید","online","جلسهٔ آنلاین")})
                Save(owner, new(today.AddDays(offset), start, start + 45, title, kind, place, "قرار نمونه"));
        }
    }
    public List<Appointment> List(long owner, DateOnly from, DateOnly until)
    {
        if (until <= from || until.DayNumber - from.DayNumber > 49) throw new InvalidInput("بازهٔ تقویم معتبر نیست.");
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT Id,Version,Day,Start,Finish,Title,Kind,Place,Notes FROM Appointments WHERE Owner=$owner AND Personal=$personal AND Day>=$from AND Day<$until ORDER BY Day,Start";
        cmd.Parameters.AddWithValue("$owner", owner);
        cmd.Parameters.AddWithValue("$personal", personal);
        cmd.Parameters.AddWithValue("$from", from.DayNumber);
        cmd.Parameters.AddWithValue("$until", until.DayNumber);
        using var r = cmd.ExecuteReader();
        List<Appointment> result = [];
        while (r.Read()) result.Add(new(r.GetInt64(0), r.GetInt32(1), new(DateOnly.FromDayNumber(r.GetInt32(2)), r.GetInt32(3), r.GetInt32(4), r.GetString(5), r.GetString(6), r.GetString(7), r.GetString(8))));
        return result;
    }
    public Appointment Save(long owner, AppointmentInput input, long? id = null, int version = 0)
    {
        var a = input.Validate(personal);
        using var db = Open();
        using var tx = db.BeginTransaction(deferred: false);
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        cmd.Parameters.AddWithValue("$owner", owner);
        cmd.Parameters.AddWithValue("$personal", personal);
        cmd.Parameters.AddWithValue("$day", a.Day.DayNumber);
        cmd.Parameters.AddWithValue("$start", a.Start);
        cmd.Parameters.AddWithValue("$end", a.End);
        cmd.Parameters.AddWithValue("$id", id ?? 0);
        cmd.CommandText = "SELECT 1 FROM Appointments WHERE Owner=$owner AND Personal=$personal AND Day=$day AND Id<>$id AND Start<$end AND Finish>$start LIMIT 1";
        if (!personal && cmd.ExecuteScalar() != null) throw new ScheduleConflict("این زمان با قرار دیگری تداخل دارد. زمان دیگری انتخاب کنید.");
        cmd.Parameters.AddWithValue("$title", a.Title);
        cmd.Parameters.AddWithValue("$kind", a.Kind);
        cmd.Parameters.AddWithValue("$place", a.Place);
        cmd.Parameters.AddWithValue("$notes", a.Notes);
        cmd.Parameters.AddWithValue("$version", version);
        cmd.CommandText = id == null
            ? "INSERT INTO Appointments(Owner,Personal,Day,Start,Finish,Title,Kind,Place,Notes) VALUES($owner,$personal,$day,$start,$end,$title,$kind,$place,$notes) RETURNING Id"
            : "UPDATE Appointments SET Day=$day,Start=$start,Finish=$end,Title=$title,Kind=$kind,Place=$place,Notes=$notes,Version=Version+1 WHERE Owner=$owner AND Personal=$personal AND Id=$id AND Version=$version RETURNING Id";
        if (cmd.ExecuteScalar() is not long key) throw new ScheduleConflict(Stale);
        tx.Commit();
        return new(key, id == null ? 1 : version + 1, a);
    }
    public void Delete(long owner, long id, int version)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "DELETE FROM Appointments WHERE Owner=$owner AND Personal=$personal AND Id=$id AND Version=$version";
        cmd.Parameters.AddWithValue("$owner", owner);
        cmd.Parameters.AddWithValue("$personal", personal);
        cmd.Parameters.AddWithValue("$id", id);
        cmd.Parameters.AddWithValue("$version", version);
        if (cmd.ExecuteNonQuery() != 1) throw new ScheduleConflict(Stale);
    }
}
