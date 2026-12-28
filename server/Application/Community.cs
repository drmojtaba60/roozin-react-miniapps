using Madar.Domain;
namespace Madar.Application;

public record ReviewInput(int Stars, string Body)
{
    public string Clean()
    {
        if (Stars is < 1 or > 5 || string.IsNullOrWhiteSpace(Body) || Body.Length > 500)
            throw new InvalidInput("امتیاز ۱ تا ۵ و متنی تا ۵۰۰ نویسه لازم است.");
        return Body.Trim();
    }
}
public record SiteReview(long Id, string Author, string Body, int Stars, string State, int Version);
public record Chapter(string Title, string Body, string Theme, bool Visible);
public record AboutPage(int Version, Chapter[] Chapters)
{
    public void Validate()
    {
        if (Chapters == null || Chapters.Length > 12 || Chapters.Any(c => c == null ||
            string.IsNullOrWhiteSpace(c.Title) || c.Title.Length > 50 ||
            string.IsNullOrWhiteSpace(c.Body) || c.Body.Length > 400 ||
            c.Theme is not ("sea" or "sun" or "sky")))
            throw new InvalidInput("حداکثر ۱۲ بخش با عنوان ۵۰ و متن ۴۰۰ نویسه‌ای مجاز است.");
    }
}
public interface ICommunity
{
    List<SiteReview> Reviews(bool published, long? owner = null);
    void Submit(Member member, ReviewInput input);
    bool Moderate(long id, int version, string state);
    AboutPage About(bool published);
    bool Save(AboutPage page);
}
