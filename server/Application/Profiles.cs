using Madar.Domain;

namespace Madar.Application;

public record Page(IReadOnlyList<Member> Items, int Total);
public record LoginInfo(Member Member, string Hash);
public interface IMembers
{
    Member? Find(long id);
    LoginInfo? Account(string email);
    Page Search(string query, int page, int size);
    byte[]? Photo(long id);
    Member Save(Member member, int expected, bool replace, byte[]? photo);
}

public interface IPhotoProcessor
{
    byte[] Normalize(byte[] input);
}

public sealed class Profiles(IMembers members, IPhotoProcessor processor)
{
    public const int Limit = 2 * 1024 * 1024;
    public Member Get(long id) => members.Find(id) ?? throw new KeyNotFoundException();
    public Member Update(long id, int version, string name, string city) =>
        members.Save(Get(id).Edit(name, city), version, false, null);
    public Member SetPhoto(long id, int version, byte[] bytes)
    {
        if (bytes.Length is 0 or > Limit) throw new InvalidInput("حجم تصویر معتبر نیست.");
        var member = Get(id);
        if (member.Version != version) throw new StaleProfile();
        return members.Save(member, version, true, processor.Normalize(bytes));
    }
    public Member DeletePhoto(long id, int version) => members.Save(Get(id), version, true, null);
    public Page Search(string? q, int page, int size)
    {
        if (page is < 1 or > 100000 || size is < 1 or > 50 || q?.Length > 80)
            throw new InvalidInput("پارامترهای جست‌وجو معتبر نیستند.");
        return members.Search(q?.Trim() ?? "", page, size);
    }
}
