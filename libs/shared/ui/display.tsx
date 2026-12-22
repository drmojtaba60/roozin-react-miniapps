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
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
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
  src,
  name,
  size = 40,
}: {
  src?: string;
  name: string;
  size?: number;
}) {
  return (
    <A.Root className="rz-avatar" style={{ width: size, height: size }}>
      <A.Image src={src} alt={name} />
      <A.Fallback aria-label={name}>
        {name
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
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cx(
        "motion-safe:animate-pulse rounded-lg bg-[var(--soft)]",
        className ?? "h-5 w-full",
      )}
    />
  );
}
export function Progress({
  label,
  value,
  max = 100,
}: {
  label: string;
  value?: number;
  max?: number;
}) {
  return (
    <progress
      className="w-full accent-[var(--accent)]"
      aria-label={label}
      value={value}
      max={max}
    />
  );
}
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <ol aria-label="مسیر صفحه" className="flex flex-wrap gap-2">
      {items.map((i, k) => (
        <li key={k} aria-current={k === items.length - 1 ? "page" : undefined}>
          {k > 0 && " / "}
          {i.href ? (
            <a className="underline" href={i.href}>
              {i.label}
            </a>
          ) : (
            i.label
          )}
        </li>
      ))}
    </ol>
  );
}
