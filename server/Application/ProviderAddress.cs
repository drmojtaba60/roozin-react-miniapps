using System.Net;
using Madar.Domain;

namespace Madar.Application;

public static class ProviderAddress
{
    private static readonly IPNetwork[] Reserved = new[] {
        "0.0.0.0/8","10.0.0.0/8","100.64.0.0/10","127.0.0.0/8","169.254.0.0/16",
        "172.16.0.0/12","192.0.0.0/24","192.0.2.0/24","192.88.99.0/24","192.168.0.0/16",
        "198.18.0.0/15","198.51.100.0/24","203.0.113.0/24","224.0.0.0/3","168.63.129.16/32",
        "2001::/23","2001:db8::/32","2002::/16","3fff::/20"
    }.Select(IPNetwork.Parse).ToArray();
    private static readonly IPNetwork GlobalV6 = IPNetwork.Parse("2000::/3");

    public static bool Public(IPAddress address)
    {
        if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();
        return (address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork || GlobalV6.Contains(address))
            && !Reserved.Any(n => n.Contains(address));
    }

    public static string Validate(string? input, string[] trusted)
    {
        var url = input?.Trim().TrimEnd('/');
        if (string.IsNullOrEmpty(url) || url.Length > 2048 || url.Any(char.IsControl) || url.Contains('\\') ||
            !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != "https" ||
            uri.UserInfo != "" || uri.Query != "" || uri.Fragment != "" || !uri.IsWellFormedOriginalString())
            throw new InvalidInput("آدرس پایهٔ HTTPS را بدون نام کاربری، پارامتر یا بخش # وارد کنید.");
        if (!trusted.Contains(url) && (uri.IsLoopback || uri.IdnHost.TrimEnd('.').EndsWith(".localhost", StringComparison.OrdinalIgnoreCase)
            || (IPAddress.TryParse(uri.IdnHost, out var ip) && !Public(ip))))
            throw new InvalidInput("برای سرویس سفارشی آدرس عمومی لازم است.");
        return url;
    }
}
