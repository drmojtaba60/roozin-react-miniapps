using Madar.Application;
using Madar.Domain;
using SkiaSharp;

namespace Madar.Infrastructure;

public sealed class PhotoProcessor : IPhotoProcessor
{
    public byte[] Normalize(byte[] input)
    {
        using var buffer = SKData.CreateCopy(input);
        using var codec = SKCodec.Create(buffer);
        if (codec is null || codec.EncodedFormat != SKEncodedImageFormat.Jpeg ||
            codec.Info.Width != codec.Info.Height || codec.Info.Width is < 128 or > 1024)
            throw new InvalidInput("تصویر باید JPEG مربعی بین ۱۲۸ و ۱۰۲۴ پیکسل باشد.");
        using var bitmap = new SKBitmap(new SKImageInfo(codec.Info.Width, codec.Info.Height, SKColorType.Bgra8888, SKAlphaType.Opaque));
        if (codec.GetPixels(bitmap.Info, bitmap.GetPixels()) != SKCodecResult.Success)
            throw new InvalidInput("تصویر ناقص یا خراب است.");
        using var encoded = bitmap.Encode(SKEncodedImageFormat.Jpeg, 92);
        return encoded.ToArray();
    }
}
