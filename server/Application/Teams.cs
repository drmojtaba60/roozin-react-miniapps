using Madar.Domain;
namespace Madar.Application;

public interface ITeamStore
{
    List<TeamProject> Visible(long actor, bool admin);
    TeamProject Load(long id);
    long Create(long actor, string name);
    void Commit(TeamProject project, TeamProject? destination = null);
    void Delete(TeamProject project);
}
public record Person(long Id, string Name, int? AvatarVersion);
public record ProjectView(long Id, string Name, long Owner, int Version, bool Manage, List<Person> Members, List<WorkItem> Tasks);
public record ProjectCommand(int Version, string Action, string? Name = null, string? Email = null, long? Member = null, Guid? TaskId = null, WorkInput? Input = null, string? Stage = null, Guid? Before = null, long? Destination = null, int? DestinationVersion = null, int? Position = null);
public sealed class Teams(ITeamStore store, IMembers members)
{
    public long Create(long actor, string name) => store.Create(actor, TeamProject.Clean(name));
    public List<ProjectView> List(long actor, bool admin)
    {
        var people = new Dictionary<long, Person>();
        Person Read(long id)
        {
            if (!people.TryGetValue(id, out var person))
            {
                var member = members.Find(id);
                people[id] = person = new(id, member?.Name ?? "کاربر حذف‌شده", member?.HasAvatar == true ? member.Version : null);
            }
            return person;
        }
        return store.Visible(actor, admin).Select(p => new ProjectView(p.Id, p.Name, p.Owner, p.Version, admin || p.Owner == actor, p.Members.Select(Read).ToList(), p.Tasks)).ToList();
    }
    public byte[]? Avatar(long actor, bool admin, long projectId, long memberId)
    {
        var project = store.Load(projectId);
        if ((!admin && !project.Members.Contains(actor)) || !project.Members.Contains(memberId)) return null;
        return members.Photo(memberId);
    }
    public void Apply(long actor, bool admin, long id, ProjectCommand c)
    {
        var p = store.Load(id);
        bool manage = admin || actor == p.Owner;
        if (!manage && (!p.Members.Contains(actor) || c.Action != "move" || c.TaskId == null || p.Find(c.TaskId.Value).Data.Assignee != actor)) throw new TeamDenied();
        if (c.Version != p.Version) throw new TeamConflict();
        TeamProject? destination = null;
        switch (c.Action)
        {
            case "rename": p = p with { Name = TeamProject.Clean(c.Name) }; break;
            case "delete": store.Delete(p); return;
            case "invite":
                long? member = admin && c.Member != null ? members.Find(c.Member.Value)?.Id : members.Account(c.Email?.Trim() ?? "")?.Member.Id;
                if (member == null || p.Members.Contains(member.Value)) throw new InvalidInput("کاربر پیدا نشد یا قبلاً عضو شده است.");
                p.Members.Add(member.Value); break;
            case "orderMember" when c.Member is long memberId && c.Position is int position:
                p.MoveMember(memberId, position);
                break;
            case "exclude" when c.Member is long who:
                if (who == p.Owner || p.Tasks.Any(t => t.Data.Assignee == who) || !p.Members.Remove(who)) throw new InvalidInput("مالک قابل حذف نیست. ابتدا تسک‌های عضو را واگذار کنید.");
                break;
            case "save" when c.Input != null: p.Save(c.TaskId, c.Input); break;
            case "remove" when c.TaskId is Guid task: p.Tasks.Remove(p.Find(task)); break;
            case "move" when c.TaskId is Guid moving && c.Stage != null: p.Move(moving, c.Stage, c.Before); break;
            case "transfer" when c.TaskId is Guid key && c.Destination is long target && target != p.Id:
                destination = store.Load(target);
                if (!admin && destination.Owner != actor) throw new TeamDenied();
                if (destination.Version != c.DestinationVersion) throw new TeamConflict();
                var item = p.Find(key);
                if (item.Data.Assignee is long a && !destination.Members.Contains(a)) throw new InvalidInput("ابتدا مسئول را عضو پروژهٔ مقصد کنید یا مسئولیت را بردارید.");
                p.Tasks.Remove(item); destination.Tasks.Add(item); break;
            default: throw new InvalidInput("درخواست تغییر پروژه معتبر نیست.");
        }
        store.Commit(p, destination);
    }
}
