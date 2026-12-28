using Madar.Application;
using Madar.Domain;
using Microsoft.Data.Sqlite;
using System.Text.Json;
namespace Madar.Infrastructure;

public sealed class SqliteCatalog(string file) : ICatalogStore
{
    SqliteConnection Open()
    {
        var db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = file, DefaultTimeout = 5 }.ToString());
        db.Open();
        return db;
    }
    public void Initialize(bool demo)
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            CREATE TABLE IF NOT EXISTS ProductCatalog(Id INTEGER PRIMARY KEY, Version INTEGER NOT NULL, Data TEXT NOT NULL);
            INSERT OR IGNORE INTO ProductCatalog VALUES(1,1,$data);
            """;
        Inventory initial = demo ? new(1,[
            new(1,"کالای دیجیتال",null,true),new(2,"صدا",1,true),new(3,"پوشیدنی",1,true),
            new(4,"میز کار",null,true),new(5,"تصویر",1,true),new(6,"هدفون",2,true),
            new(7,"اسپیکر",2,true),new(8,"روشنایی",4,true)
        ],[
            new(0,"هدفون استودیو","MD-001",6,3480000,14,"هدفون دورگوشی برای شنیدن جزئیات موسیقی.",null,true),
            new(1,"ساعت هوشمند","MD-002",3,4250000,5,"همراه روزانه برای ورزش و پیگیری فعالیت.",null,true),
            new(2,"کیبورد مکانیکی","MD-003",4,2690000,18,"کلیدهای مکانیکی با چیدمان فشرده.",null,true),
            new(3,"اسپیکر همراه","MD-004",7,1560000,12,"پخش موسیقی در خانه و سفر.",null,true),
            new(4,"چراغ مطالعه","MD-005",8,980000,3,"نور قابل تنظیم برای میز کار.",null,true),
            new(5,"دوربین دیجیتال","MD-006",5,8350000,9,"ثبت تصویر در سفر و زندگی روزمره.",null,true)
        ]) : new(1,[],[]);
        cmd.Parameters.AddWithValue("$data",JsonSerializer.Serialize(initial));
        cmd.ExecuteNonQuery();
    }
    public Inventory Load()
    {
        using var db = Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT Data FROM ProductCatalog WHERE Id=1";
        var data = JsonSerializer.Deserialize<Inventory>((string)cmd.ExecuteScalar()!)!;
        if (data.Products.Any(p=>p.Image.HasValue))
        {
            cmd.CommandText = "SELECT Id FROM Gallery";
            using var rows = cmd.ExecuteReader();
            HashSet<long> images = [];
            while(rows.Read()) images.Add(rows.GetInt64(0));
            for(int i=0;i<data.Products.Count;i++)
                if(data.Products[i].Image is long id && !images.Contains(id)) data.Products[i]=data.Products[i] with {Image=null};
        }
        return data;
    }
    public bool Commit(Inventory data, long? image)
    {
        using var db = Open();
        using var tx = db.BeginTransaction();
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        if(image.HasValue)
        {
            cmd.CommandText = "SELECT 1 FROM Gallery WHERE Id=$id";
            cmd.Parameters.AddWithValue("$id",image.Value);
            if(cmd.ExecuteScalar()==null) throw new InvalidInput("تصویر انتخاب‌شده در گالری موجود نیست.");
            cmd.Parameters.Clear();
        }
        cmd.CommandText = "UPDATE ProductCatalog SET Version=Version+1,Data=$data WHERE Id=1 AND Version=$version";
        cmd.Parameters.AddWithValue("$version",data.Version);
        cmd.Parameters.AddWithValue("$data",JsonSerializer.Serialize(data with {Version=data.Version+1}));
        if(cmd.ExecuteNonQuery()!=1) return false;
        tx.Commit();
        return true;
    }
}
