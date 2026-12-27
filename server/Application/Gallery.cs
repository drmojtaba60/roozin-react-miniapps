using Madar.Domain;
namespace Madar.Application;

public record GalleryPage(List<Picture> Items, int Total, List<string> Categories);
public record GalleryQuery(string? Q, string? Category, string? Sort, bool? Asc, long? From, long? Until, bool? Modified, int? Page, int? Size);
public interface IGallery
{
    GalleryPage Search(GalleryQuery query);
    byte[]? File(long id, bool thumb);
    Picture Add(Caption caption, byte[] image);
    Picture Edit(long id, int version, Caption caption);
    void Delete(long id, int version);
}
