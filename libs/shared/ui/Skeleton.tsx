import type { CSSProperties } from "react";
import "./skeleton.css";

export type SkeletonProps = {
  variant?: "text" | "circle" | "rect";
  animation?: "wave" | "pulse" | "none";
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  lines?: number;
  className?: string;
};
export function Skeleton({
  variant = "rect",
  animation = "wave",
  width,
  height,
  lines = 1,
  className = "",
}: SkeletonProps) {
  const count =
    variant === "text" && Number.isFinite(lines)
      ? Math.min(100, Math.max(1, Math.floor(lines)))
      : 1;
  return (
    <span
      aria-hidden="true"
      className={"grid gap-2 " + className}
      style={{ width: width ?? (variant === "circle" ? 48 : "100%") }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          data-motion={animation}
          className="rz-placeholder"
          style={{
            height:
              variant === "circle"
                ? undefined
                : (height ?? (variant === "text" ? "0.85em" : 120)),
            aspectRatio: variant === "circle" ? "1" : undefined,
            borderRadius:
              variant === "circle" ? "50%" : variant === "text" ? 999 : 14,
            width: i > 0 && i === count - 1 ? "67%" : "100%",
          }}
        />
      ))}
    </span>
  );
}
