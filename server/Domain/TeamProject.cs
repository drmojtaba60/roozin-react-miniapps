namespace Madar.Domain;

public record WorkInput(string Title, string Description, string Priority, DateOnly? Due, long? Assignee, string Stage);
public record WorkItem(Guid Id, WorkInput Data);
public record TeamProject(long Id, long Owner, string Name, int Version, List<long> Members, List<WorkItem> Tasks)
{
    public static string Clean(string? value)
    {
        var name = value?.Trim() ?? "";
        if (name.Length is 0 or > 100) throw new InvalidInput("نام باید بین ۱ تا ۱۰۰ نویسه باشد.");
        return name;
    }
    public WorkItem Find(Guid id) => Tasks.Find(t => t.Id == id) ?? throw new KeyNotFoundException();
    public static void CheckStage(string stage)
    {
        if (stage is not ("todo" or "doing" or "review" or "done")) throw new InvalidInput("مرحله معتبر نیست.");
    }
    public void Save(Guid? id, WorkInput input)
    {
        CheckStage(input.Stage);
        if (input.Priority is not ("low" or "normal" or "high") || input.Description?.Length > 1500) throw new InvalidInput("اولویت یا طول شرح معتبر نیست.");
        if (input.Assignee is long assignee && !Members.Contains(assignee)) throw new InvalidInput("مسئول باید عضو پروژه باشد.");
        var item = new WorkItem(id ?? Guid.NewGuid(), input with { Title = Clean(input.Title), Description = input.Description?.Trim() ?? "" });
        if (id == null) Tasks.Add(item);
        else Tasks[Tasks.IndexOf(Find(id.Value))] = item;
    }
    public void MoveMember(long member, int position)
    {
        if (position < 0 || position >= Members.Count || !Members.Remove(member))
            throw new InvalidInput("عضو یا جایگاه انتخاب‌شده معتبر نیست.");
        Members.Insert(position, member);
    }
    public void Move(Guid id, string stage, Guid? before)
    {
        CheckStage(stage);
        var task = Find(id);
        if (before == id || (before != null && Find(before.Value).Data.Stage != stage)) throw new InvalidInput("موقعیت مقصد معتبر نیست.");
        Tasks.Remove(task);
        Tasks.Insert(before == null ? Tasks.Count : Tasks.IndexOf(Find(before.Value)), task with { Data = task.Data with { Stage = stage } });
    }
}
public class TeamDenied() : Exception("مجوز این عملیات را ندارید.");
public class TeamConflict() : Exception("پروژه تغییر کرده است. آخرین نسخه را دریافت و دوباره بررسی کنید.");
