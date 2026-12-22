import type { BrandProps } from "./types";

const widths = { sm: 28, md: 40, lg: 56, xl: 80 };
/** در کنار نام متنی، نماد تزئینی است تا صفحه‌خوان نام برند را دوبار نخواند. */
export function RoozinSymbol({
  size = "md",
  alt = "روزین",
  className,
}: Pick<BrandProps, "size" | "className"> & { alt?: string }) {
  return (
    <img
      className={className}
      width={widths[size]}
      height={widths[size]}
      src={import.meta.env.BASE_URL + "branding/roozin-symbol.svg"}
      alt={alt}
    />
  );
}
