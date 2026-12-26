import { Avatar as A } from "radix-ui";
import type { ReactNode, ComponentProps } from "react";
import type { Tone } from "./actions";
import { cx } from "./core";
import { LoaderCircle } from "lucide-react";
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cx("rz-card", className)} />;
}
export function Stack({
  horizontal,
  className,
  ...props
}: ComponentProps<"div"> & { horizontal?: boolean }) {
  return (
    <div
      {...props}
      className={cx(
        "flex gap-3 min-w-0",
        horizontal ? "flex-wrap items-center" : "flex-col",
        className,
      )}
    />
  );
}
export function Divider(props: ComponentProps<"hr">) {
  return (
    <hr
      {...props}
      className={cx("border-[var(--line)] my-3", props.className)}
    />
  );
}
export function Badge({
  count,
  overflowCount = 99,
  showZero = false,
  tone = "neutral",
  children,
}: {
  count?: number;
  overflowCount?: number;
  showZero?: boolean;
  tone?: Tone;
  children?: ReactNode;
}) {
  if (count !== undefined)
    return (
      <span className="rx-count">
        {children}
        {(count > 0 || showZero) && (
          <sup dir="ltr" data-tone={tone}>
            {count > overflowCount
              ? overflowCount.toLocaleString("fa") + "+"
              : count.toLocaleString("fa")}
          </sup>
        )}
      </span>
    );
  return (
    <span className="rz-badge" data-tone={tone}>
      {children}
    </span>
  );
}
export function Alert({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      className="rz-alert"
      role={tone === "danger" ? "alert" : "status"}
      data-tone={tone}
    >
      {title && <strong className="block">{title}</strong>}
      {children}
      {action}
    </div>
  );
}
export function Avatar({
  icon,
  src,
  name,
  size = 40,
}: {
  src?: string;
  icon?: ReactNode;
  name: string;
  size?: number;
}) {
  return (
    <A.Root className="rz-avatar" style={{ width: size, height: size }}>
      <A.Image src={src} alt={name} />
      <A.Fallback aria-label={name}>
        {icon ??
          name
            .split(" ")
            .map((s) => s[0])
            .slice(0, 2)
            .join("")}
      </A.Fallback>
    </A.Root>
  );
}
export function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Card>
      <small>
        {icon}
        {label}
      </small>
      <strong className="text-2xl">{value}</strong>
      {detail}
    </Card>
  );
}
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="grid gap-3 justify-items-center text-center p-8">
      {icon}
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
export function Spinner({ label = "در حال بارگذاری" }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <LoaderCircle className="motion-safe:animate-spin" />
      {label}
    </span>
  );
}
import { Skeleton as Shape, type SkeletonProps as ShapeProps } from "./Skeleton";
export type SkeletonProps = ShapeProps & { rows?: number; avatar?: boolean; active?: boolean };
export function Skeleton({ rows, avatar, active, ...props }: SkeletonProps) {
  if (props.variant || props.animation || props.lines !== undefined || props.width !== undefined || props.height !== undefined) {
    return <Shape {...props} variant={props.variant ?? (props.lines !== undefined || rows !== undefined ? "text" : "rect")} lines={props.lines ?? rows} animation={active === false ? "none" : props.animation} />;
  }
  return <LegacySkeleton className={props.className} rows={rows} avatar={avatar} active={active} />;
}
function LegacySkeleton({
  className,
  rows = 1,
  avatar = false,
  active = true,
}: {
  className?: string;
  rows?: number;
  avatar?: boolean;
  active?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cx(
        "flex items-start gap-3",
        active && "motion-safe:animate-pulse",
      )}
    >
      {avatar && <div className="size-11 rounded-full bg-[var(--soft)]" />}
      <div className="flex-1 grid gap-2">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            style={rows > 1 && i === rows - 1 ? { width: "64%" } : undefined}
            className={cx(
              "rounded-lg bg-[var(--soft)]",
              className ?? "h-5 w-full",
            )}
          />
        ))}
      </div>
    </div>
  );
}
export function Progress({
  showValue = false,
  tone = "brand",
  label,
  value,
  max = 100,
}: {
  label: string;
  value?: number;
  max?: number;
  showValue?: boolean;
  tone?: Tone;
}) {
  return (
    <div className="ru-progress" data-tone={tone}>
      <progress
        className="w-full accent-[var(--accent)]"
        aria-label={label}
        value={value}
        max={max}
      />
      {showValue && value !== undefined && max > 0 && (
        <span>
          {Math.round(
            Math.max(0, Math.min(1, value / max)) * 100,
          ).toLocaleString("fa")}
          ٪
        </span>
      )}
    </div>
  );
}
