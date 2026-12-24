import type { ComponentProps, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cx } from "./core";
export type Size = "sm" | "md" | "lg";
export type Tone =
  "neutral" | "brand" | "success" | "warning" | "danger" | "info";
export type ButtonProps = ComponentProps<"button"> & {
  variant?: "solid" | "outline" | "soft" | "ghost" | "dashed" | "link";
  shape?: "default" | "circle" | "round" | "square";
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  loading?: boolean;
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
  shape = "default",
  icon,
  iconPosition = "start",
  loading,
  busy = loading,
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
      data-shape={shape}
      data-variant={variant}
      data-size={size}
      data-tone={tone}
      disabled={disabled || busy}
      aria-busy={busy}
    >
      {busy ? (
        <LoaderCircle className="motion-safe:animate-spin" aria-hidden />
      ) : (
        (startIcon ?? (iconPosition === "start" ? icon : null))
      )}
      {children}
      {!busy && (endIcon ?? (iconPosition === "end" ? icon : null))}
    </button>
  );
}
export function IconButton({
  label,
  icon,
  ...rest
}: Omit<ButtonProps, "children"> & { label: string; icon: ReactNode }) {
  return (
    <Button
      variant="ghost"
      title={label}
      {...rest}
      aria-label={label}
      icon={icon}
    />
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
  icon?: ReactNode;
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
          startIcon={o.icon}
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
