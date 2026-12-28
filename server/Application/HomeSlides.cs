using Madar.Domain;
namespace Madar.Application;

public record HomeSlide(long ImageId, string Title, string Subtitle, string Audience, bool Enabled);
public record SlideDeck(int Version, int Seconds, HomeSlide[] Slides)
{
    public void Validate()
    {
        if (Seconds is < 3 or > 20 || Slides == null || Slides.Length > 12)
            throw new InvalidInput("حداکثر ۱۲ اسلاید و فاصلهٔ ۳ تا ۲۰ ثانیه مجاز است.");
        foreach (var s in Slides)
            if (s == null || s.ImageId <= 0 || string.IsNullOrWhiteSpace(s.Title) || s.Title.Length > 60 ||
                s.Subtitle == null || s.Subtitle.Length > 140 || s.Audience is not ("both" or "customer" or "pwa"))
                throw new InvalidInput("متن، تصویر یا مقصد اسلاید معتبر نیست.");
    }
}
public interface IHomeSlides
{
    SlideDeck Read(string? audience = null);
    byte[]? PublishedImage(string audience, long id);
    void Save(SlideDeck deck);
}
public sealed class SlideConflict() : Exception("اسلایدها تغییر کرده‌اند. نسخه جدید را دریافت کنید.");
