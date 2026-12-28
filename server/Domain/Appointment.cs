namespace Madar.Domain;

public sealed record AppointmentInput(DateOnly Day, int Start, int End, string Title, string Kind, string Place, string Notes)
{
    public AppointmentInput Validate(bool personal = false)
    {
        if (Day.Year is < 1900 or > 2200 || Start < 0 || (End > 1439 && !(personal && Start == 0 && End == 1440)) || Start >= End)
            throw new InvalidInput("تاریخ و زمان را بررسی کنید. پایان باید بعد از شروع در همان روز باشد.");
        var value = this with { Title = Title?.Trim() ?? "", Place = Place?.Trim() ?? "", Notes = Notes?.Trim() ?? "" };
        if (value.Title.Length is 0 or > 100 || value.Place.Length > 150 || value.Notes.Length > 1000 ||
            Kind is not ("work" or "personal" or "health" or "online"))
            throw new InvalidInput("عنوان، دسته و طول متن را بررسی کنید.");
        return value;
    }
}
public sealed record Appointment(long Id, int Version, AppointmentInput Details);
public sealed class ScheduleConflict(string message) : Exception(message);
