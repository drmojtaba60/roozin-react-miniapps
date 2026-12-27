namespace Madar.Domain;

public sealed record Member(long Id, string Name, string Email, string City, string Role, int Version, bool HasAvatar)
{
    public Member Edit(string name, string city)
    {
        name = name?.Trim() ?? "";
        city = city?.Trim() ?? "";
        if (name.Length is < 2 or > 70 || city.Length > 60 || name.Any(char.IsControl) || city.Any(char.IsControl))
            throw new InvalidInput("نام باید بین ۲ و ۷۰ نویسه و شهر حداکثر ۶۰ نویسه باشد.");
        return this with { Name = name, City = city };
    }
}

public sealed class InvalidInput(string message) : Exception(message);
public sealed class StaleProfile() : Exception("پروفایل تغییر کرده است. اطلاعات را دوباره بخوانید.");
