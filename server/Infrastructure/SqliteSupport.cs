using System.Text.Json;
using Madar.Domain;
using Madar.Application;
using Microsoft.Data.Sqlite;
namespace Madar.Infrastructure;

public sealed class SqliteSupport(string file):ISupport
{
    SqliteConnection Open()
    {
        var db=new SqliteConnection(new SqliteConnectionStringBuilder{DataSource=file,DefaultTimeout=5}.ToString());
        db.Open();
        return db;
    }
    public void Initialize(bool demo)
    {
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="""
            CREATE TABLE IF NOT EXISTS SupportConfig(Id INTEGER PRIMARY KEY,Version INTEGER NOT NULL,Data TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS Inquiries(Id INTEGER PRIMARY KEY AUTOINCREMENT, Owner INTEGER NOT NULL,
            Author TEXT NOT NULL,Subject TEXT NOT NULL,Body TEXT NOT NULL,Created INTEGER NOT NULL,Reply TEXT,Version INTEGER NOT NULL DEFAULT 1);
            CREATE INDEX IF NOT EXISTS InquiryOwner ON Inquiries(Owner,Id);
            INSERT OR IGNORE INTO SupportConfig VALUES(1,1,$data);
            """;
        SupportPage page=demo?new(1,"","support@example.test","تهران · دفتر نمونهٔ مدار","شنبه تا چهارشنبه، ۹ تا ۱۷",[
            new("سفارش","چطور سفارش خود را پیگیری کنم؟","در پنل کاربر، بخش «سفارش‌های من» را باز کنید تا وضعیت هر سفارش را ببینید.",true),
            new("حساب کاربری","چطور عکس پروفایلم را تغییر دهم؟","در پروفایل، عکس جدیدی انتخاب کنید. پس از برش و تأیید، تصویر را ذخیره کنید.",true),
            new("فایل‌ها","حداکثر حجم هر فایل چقدر است؟","در بخش فایل‌ها می‌توانید فایل‌هایی تا ۱۰ مگابایت ارسال کنید. فضای حساب ۱۰۰ مگابایت است.",true),
            new("پشتیبانی","پاسخ پیامم را کجا ببینم؟","با همان حساب وارد بخش تماس با ما شوید و «پیام‌های من» را باز کنید.",true)
        ]):new(1,"","","","",[]);
        cmd.Parameters.AddWithValue("$data",JsonSerializer.Serialize(page));
        cmd.ExecuteNonQuery();
    }
    public SupportPage Read(bool admin)
    {
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="SELECT Data FROM SupportConfig WHERE Id=1";
        var page=JsonSerializer.Deserialize<SupportPage>((string)cmd.ExecuteScalar()!)!;
        return admin?page:page with {Items=page.Items.Where(i=>i.Visible).ToArray()};
    }
    public bool Save(SupportPage page)
    {
        page.Validate();
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="UPDATE SupportConfig SET Data=$data,Version=Version+1 WHERE Id=1 AND Version=$v";
        cmd.Parameters.AddWithValue("$data",JsonSerializer.Serialize(page with {Version=page.Version+1}));
        cmd.Parameters.AddWithValue("$v",page.Version);
        return cmd.ExecuteNonQuery()==1;
    }
    public long Send(Member user,Inquiry inquiry)
    {
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="INSERT INTO Inquiries(Owner,Author,Subject,Body,Created) VALUES($owner,$name,$subject,$body,$now) RETURNING Id";
        cmd.Parameters.AddWithValue("$owner",user.Id);
        cmd.Parameters.AddWithValue("$name",user.Name);
        cmd.Parameters.AddWithValue("$subject",SupportText.Check(inquiry.Subject,120));
        cmd.Parameters.AddWithValue("$body",SupportText.Check(inquiry.Body,2000));
        cmd.Parameters.AddWithValue("$now",DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
        return (long)cmd.ExecuteScalar()!;
    }
    public List<SupportMessage> Inbox(long? owner)
    {
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="SELECT Id,Author,Subject,Body,Created,Reply,Version FROM Inquiries WHERE $owner IS NULL OR Owner=$owner ORDER BY Id DESC";
        cmd.Parameters.AddWithValue("$owner",(object?)owner??DBNull.Value);
        using var r=cmd.ExecuteReader();
        List<SupportMessage> result=[];
        while(r.Read()) result.Add(new(r.GetInt64(0),r.GetString(1),r.GetString(2),r.GetString(3),r.GetInt64(4),r.IsDBNull(5)?null:r.GetString(5),r.GetInt32(6)));
        return result;
    }
    public bool Answer(long id,AnswerInput input)
    {
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="UPDATE Inquiries SET Reply=$reply,Version=Version+1 WHERE Id=$id AND Version=$v";
        cmd.Parameters.AddWithValue("$id",id);
        cmd.Parameters.AddWithValue("$reply",SupportText.Check(input.Reply,2000));
        cmd.Parameters.AddWithValue("$v",input.Version);
        return cmd.ExecuteNonQuery()==1;
    }
    public bool Delete(long id,int version)
    {
        using var db=Open();
        using var cmd=db.CreateCommand();
        cmd.CommandText="DELETE FROM Inquiries WHERE Id=$id AND Version=$v";
        cmd.Parameters.AddWithValue("$id",id);
        cmd.Parameters.AddWithValue("$v",version);
        return cmd.ExecuteNonQuery()==1;
    }
}
