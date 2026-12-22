/// <reference types="vite/client" />
import { RoozinSymbol } from "./RoozinSymbol";
import type { BrandProps } from "./types";
export function RoozinLogo({
  variant = "horizontal",
  language = "fa",
  size = "md",
  theme = "auto",
  className,
}: BrandProps) {
  const title = language === "fa" ? "روزین" : "Roozin";
  if (variant === "symbol")
    return <RoozinSymbol size={size} className={className} alt={title} />;
  return (
    <span
      lang={language}
      dir={language === "fa" ? "rtl" : "ltr"}
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 9,
        fontWeight: 800,
        fontSize: { sm: 18, md: 25, lg: 34, xl: 48 }[size],
        color:
          theme === "auto" ? "inherit" : theme === "dark" ? "white" : "#522ab6",
        flexDirection: variant === "vertical" ? "column" : "row",
      }}
    >
      <RoozinSymbol size={size} alt="" />
      {title}
    </span>
  );
}
