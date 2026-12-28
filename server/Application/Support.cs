using Madar.Domain;
using System.Net.Mail;
namespace Madar.Application;

public record Faq(string Category,string Question,string Answer,bool Visible);
public record SupportPage(int Version,string Phone,string Email,string Address,string Hours,Faq[] Items)
{
    public void Validate()
    {
        if (Phone == null || Phone.Length>32 || Phone.Any(c=>!char.IsDigit(c)&&!"+ -()".Contains(c))
            || Email==null || Email.Length>150 || Email.Length>0 && (!MailAddress.TryCreate(Email,out var mail)||mail.Address!=Email||Email.IndexOfAny(['?', '#', '&'])>=0)
            || Address==null || Address.Length>240 || Hours==null || Hours.Length>120)
            throw new InvalidInput("اطلاعات تماس را بررسی کنید.");
        if(Items==null || Items.Length>80) throw new InvalidInput("تا ۸۰ سؤال مجاز است.");
        foreach(var item in Items)
        {
            if(item==null)throw new InvalidInput("سؤال معتبر نیست.");
            SupportText.Check(item.Category,40);
            SupportText.Check(item.Question,180);
            SupportText.Check(item.Answer,1500);
        }
    }
}
public static class SupportText
{
    public static string Check(string? text,int max)
    {
        if(string.IsNullOrWhiteSpace(text)||text.Length>max)throw new InvalidInput("متن خالی یا بیش از اندازه است.");
        return text.Trim();
    }
}
public record SupportMessage(long Id,string Author,string Subject,string Body,long Created,string? Reply,int Version);
public record Inquiry(string Subject,string Body);
public record AnswerInput(int Version,string Reply);
public interface ISupport
{
    SupportPage Read(bool admin);
    bool Save(SupportPage page);
    long Send(Member user,Inquiry inquiry);
    List<SupportMessage> Inbox(long? owner);
    bool Answer(long id, AnswerInput input);
    bool Delete(long id,int version);
}
