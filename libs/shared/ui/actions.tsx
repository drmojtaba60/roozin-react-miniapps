import type { ComponentProps, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cx } from "./core";
export type Size = "sm" | "md" | "lg";
export type Tone =
  "neutral" | "brand" | "success" | "warning" | "danger" | "info";
export type ButtonProps = ComponentProps<"button"> & {
  variant?: "solid" | "outline" | "soft" | "ghost";
  tone?: Tone;
  size?: Size;
  busy?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  fullWidth?: boolean;
};
/** دکمهٔ عادی حتی داخل فرم، تنها با تعیین صریح نوع submit فرم را ارسال می‌کند. */
export function Button({
  type = "button",
  variant = "solid",
  tone = "brand",
  size = "md",
  busy,
  disabled,
  startIcon,
  endIcon,
  children,
  className,
  fullWidth,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={cx("rz-btn", fullWidth && "w-full", className)}
      data-variant={variant}
      data-size={size}
      data-tone={tone}
      disabled={disabled || busy}
      aria-busy={busy}
    >
      {busy ? (
        <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
      ) : (
        startIcon
      )}
      {children}
      {endIcon}
    </button>
  );
}
export function IconButton({
  label,
  icon,
  ...rest
}: Omit<ButtonProps, "children"> & { label: string; icon: ReactNode }) {
  return (
    <Button variant="ghost" title={label} {...rest} aria-label={label}>
      {icon}
    </Button>
  );
}
export function ButtonGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {children}
    </div>
  );
}
export type Choice<T extends string = string> = {
  value: T;
  label: string;
  disabled?: boolean;
};
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly Choice<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ButtonGroup label={label}>
      {options.map((o) => (
        <Button
          key={o.value}
          disabled={o.disabled}
          aria-pressed={value === o.value}
          variant={value === o.value ? "soft" : "ghost"}
          tone={value === o.value ? "brand" : "neutral"}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </Button>
      ))}
    </ButtonGroup>
  );
}
