using System.Net;
using System.Net.Sockets;
using Madar.Application;

namespace Madar.Infrastructure;

public static class ProviderConnection
{
    public static async ValueTask<Stream> Connect(SocketsHttpConnectionContext context, CancellationToken token)
    {
        var target = context.DnsEndPoint;
        var addresses = await Dns.GetHostAddressesAsync(target.Host, token);
        if (addresses.Length == 0 || addresses.Any(ip => !ProviderAddress.Public(ip)))
            throw new HttpRequestException("Provider address is not public.");
        // Connect to the checked addresses without a second DNS lookup. TLS still uses the original hostname.
        var socket = new Socket(SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        try
        {
            await socket.ConnectAsync(addresses, target.Port, token);
            return new NetworkStream(socket, ownsSocket: true);
        }
        catch { socket.Dispose(); throw; }
    }
}
