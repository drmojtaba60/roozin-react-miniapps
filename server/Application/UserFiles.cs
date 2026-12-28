using Madar.Domain;
namespace Madar.Application;

public record StoredFile(Guid Id, string Name, long Size, DateTimeOffset Created);
public interface IUserFiles
{
    List<StoredFile> List(long owner);
    StoredFile Save(long owner, Guid id, string name, byte[] bytes);
    (string Name, byte[] Bytes) Read(long owner, Guid id);
    void Delete(long owner, Guid id);
}
public static class FileRules
{
    public const int Limit = 10 * 1024 * 1024;
    public const int Quota = 10 * Limit;
    public static void Check(Guid id, string name, long size)
    {
        if (id == Guid.Empty || size is <= 0 or > Limit || string.IsNullOrWhiteSpace(name)
            || name.Length > 160 || name is "." or ".." || name.Any(char.IsControl)
            || name.IndexOfAny(['/', '\\', ':', '\u202e']) >= 0)
            throw new InvalidInput("نام یا اندازه فایل معتبر نیست.");
    }
}
