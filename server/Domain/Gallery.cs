namespace Madar.Domain;

public sealed record Picture(long Id, string Name, string Category, string Description, long Created, long Updated, int Version);
public sealed record Caption(string Name, string Category, string Description)
{
    public Caption Validate()
    {
        var clean = new Caption(Name?.Trim() ?? "", Category?.Trim() ?? "", Description?.Trim() ?? "");
        if (clean.Name.Length is 0 or > 100 || clean.Category.Length is 0 or > 50 || clean.Description.Length > 500 || clean.Name.Any(char.IsControl) || clean.Category.Any(char.IsControl))
            throw new InvalidInput("نام تا ۱۰۰ و دسته تا ۵۰ نویسه الزامی‌اند. توضیحات حداکثر ۵۰۰ نویسه باشد.");
        return clean;
    }
}
public sealed class GalleryConflict() : Exception("این تصویر تغییر کرده یا حذف شده است. فهرست را تازه کنید.");
