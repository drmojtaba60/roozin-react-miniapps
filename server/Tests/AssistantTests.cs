using Madar.Application;
using Madar.Domain;
using Xunit;
namespace Madar.Tests;
public class AssistantTests
{
    readonly Inventory catalog=new(1,[new(1,"صدا",null,true),new(2,"خصوصی",null,false)],
        [new(0,"هدفون","HF",1,2500000,4,"",null,true),new(1,"اسپیکر","SP",1,1400000,1,"",null,true),new(2,"پنهان","XX",2,1,1,"",null,true)]);
    readonly SupportPage support=new(1,"","a@example.test","","",[new("خرید","پیگیری سفارش","راهنمای سفارش",true),new("تست","خصوصی","محرمانه",false)]);
    [Fact]
    public void AnswersOnlyFromPublishedSources()
    {
        ChatReply Ask(string q,int[]? ids=null)=>Assistant.Respond(new(q,ids),catalog,support);
        Assert.Equal(1,Assert.Single(Ask("تا ۲ میلیون تومان").Products).Id);
        Assert.Equal(0,Ask("گران‌ترین کدام است؟",[0,1,2]).Products.First().Id);
        Assert.Equal(2,Ask("محصولات موجود").Products.Length);
        Assert.Equal("راهنمای سفارش",Ask("پیگیری سفارش").Text);
        Assert.Empty(Ask("خصوصی").Products);
        Assert.DoesNotContain("محرمانه",Ask("خصوصی").Text);
        Assert.Throws<InvalidInput>(()=>Ask(" "));
    }
}
