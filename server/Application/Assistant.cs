using Madar.Domain;
using System.Text.RegularExpressions;
using System.Globalization;
namespace Madar.Application;

public record ChatQuestion(string Text, int[]? Previous = null);
public record ChatReply(string Text, string Source, CatalogItem[] Products, string[] Suggestions);
public static class Assistant
{
    static string Normalize(string s)
    {
        var text = s.ToLowerInvariant().Replace('ي','ی').Replace('ك','ک').Replace('‌',' ').Replace("٬","").Replace(",","").Replace('٫','.');
        for(int i=0;i<10;i++) text=text.Replace((char)('۰'+i),(char)('0'+i)).Replace((char)('٠'+i),(char)('0'+i));
        return Regex.Replace(text,@"[^\p{L}0-9.]+"," ").Trim();
    }
    static readonly HashSet<string> Ignore = new("در که از به تا چطور برای رو را من و یا با یک چه است می چند هست آیا چگونه کنم میشه چقدر کجا باید سایت".Split());
    static string[] Words(string s) => Normalize(s).Split(' ',StringSplitOptions.RemoveEmptyEntries).Where(w=>!Ignore.Contains(w)).Distinct().ToArray();
    static long? Budget(string text)
    {
        var m=Regex.Match(text,@"(?:^| )([0-9]+(?:\.[0-9]+)?) *(میلیون|هزار|تومان|تومن|ملیون)?");
        if(!m.Success || (!m.Groups[2].Success && m.Groups[1].Length<5))return null;
        if(!decimal.TryParse(m.Groups[1].Value,CultureInfo.InvariantCulture,out var amount)||amount>100000000000)return null;
        return (long)(amount*(m.Groups[2].Value switch {"میلیون" or "ملیون"=>1000000,"هزار"=>1000,_=>1}));
    }
    public static ChatReply Respond(ChatQuestion input, Inventory catalog, SupportPage help)
    {
        var q=Normalize(SupportText.Check(input.Text,600));
        if(input.Previous?.Length>6)throw new InvalidInput("تعداد کالاها معتبر نیست.");
        bool Has(params string[] keys)=>keys.Any(k=>q.Contains(k,StringComparison.Ordinal));
        string[] prompts=["محصولات موجود","پیگیری سفارش","ساعت پاسخ‌گویی"];
        if(q is "سلام" or "درود" or "سلام خوبی")return new("سلام! برای خرید، انتخاب کالا یا راهنمایی دربارهٔ سایت چه کمکی از من برمی‌آید؟","راهنما",[],prompts);
        if(Has("تماس","تلفن","ایمیل","آدرس","نشانی","ساعت پاسخ","ساعات کاری","شماره پشتیبانی")){
            var info=string.Join("\n",new[]{help.Phone,help.Email,help.Hours,help.Address}.Where(x=>!string.IsNullOrWhiteSpace(x)));
            return new(info.Length>0?info:"در بخش تماس با ما برای تیم پشتیبانی پیام بفرستید.","تماس با ما",[],["پیگیری سفارش","محصولات موجود"]);
        }
        var words=Words(q);
        var faq=help.Items.Where(f=>f.Visible).Select(f=>(Faq:f,Score:Words(f.Question).Intersect(words).Count()*2+(words.Contains(Normalize(f.Category))?1:0)))
            .OrderByDescending(x=>x.Score).FirstOrDefault();
        var inventory=catalog.Published();
        var matches=inventory.Products.Where(p=>Words(p.Title).Any(words.Contains)||q.Replace(" ","").Contains(Normalize(p.Sku).Replace(" ",""))).ToArray();
        if(matches.Length==0&&faq.Score>=2)return new(faq.Faq.Answer,"سؤالات متداول",[],prompts);
        var budget=Budget(q);
        var categories=inventory.Categories.Where(c=>q.Contains(Normalize(c.Name))).Select(c=>c.Id).ToHashSet();
        for(int depth=0;depth<8;depth++)foreach(var c in inventory.Categories)if(c.Parent.HasValue&&categories.Contains(c.Parent.Value))categories.Add(c.Id);
        bool follow=matches.Length==0&&categories.Count==0&&input.Previous?.Length>0&&Has("بین این","مقایسه","ارزون","ارزان","گرون","گران","موجودیش","قیمتش","همین","کدوم","کدام");
        if(matches.Length==0&&categories.Count==0&&!follow&&budget==null&&!Has("محصولات","کالاها","ارزانترین","ارزان ترین","پیشنهاد خرید"))
            return new("برای این پرسش پاسخ مطمئنی پیدا نکردم. نام محصول یا موضوع را دقیق‌تر بنویسید یا از پشتیبانی بپرسید.","راهنما",[],prompts);
        IEnumerable<CatalogItem> items=matches.Length>0?matches:inventory.Products;
        if(follow)items=items.Where(p=>input.Previous!.Contains(p.Id));
        if(categories.Count>0&&matches.Length==0)items=items.Where(p=>categories.Contains(p.Category));
        if(budget!=null)items=items.Where(p=>p.Price<=budget);
        if(matches.Length==0&&!follow||Has("فقط موجود"))items=items.Where(p=>p.Stock>0);
        var rows=(Has("گران","گرون")?items.OrderByDescending(p=>p.Price):items.OrderBy(p=>p.Price)).Take(6).ToArray();
        if(rows.Length==0)return new("کالایی با این شرایط پیدا نشد. بودجه یا دسته را تغییر دهید.","کاتالوگ",[],["محصولات موجود","تماس با ما"]);
        var message=rows.Length==1?$"{rows[0].Title} · {(rows[0].Stock>0?"موجود":"ناموجود")}\n{rows[0].Description}":
            Has("گران","گرون")?$"بالاترین قیمت این فهرست مربوط به {rows[0].Title} است.":$"از کمترین قیمت مرتب کردم. {rows[0].Title} ارزان‌ترین گزینه در این فهرست است.";
        return new(message,"کاتالوگ",rows,rows.Length>1?["کدام ارزان‌تر است؟","گران‌ترین کدام است؟"]:["محصولات موجود","تماس با ما"]);
    }
}
