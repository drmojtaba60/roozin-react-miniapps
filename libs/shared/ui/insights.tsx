import type { ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, Check } from "lucide-react";
import type { Tone } from "./actions";
import { Avatar } from "./display";

export function AvatarGroup({
  people,
  max = 3,
  size = 34,
}: {
  people: readonly { id: string; name: string; src?: string }[];
  max?: number;
  size?: number;
}) {
  const visible = people.slice(0, Math.max(1, max));
  return (
    <div className="rz-people">
      {visible.map((p) => (
        <span title={p.name} key={p.id}>
          <Avatar name={p.name} src={p.src} size={size} />
        </span>
      ))}
      {visible.length < people.length && (
        <span
          className="rz-extra"
          style={{ width: size, height: size }}
          title={people
            .slice(visible.length)
            .map((p) => p.name)
            .join("، ")}
          dir="ltr"
        >
          +{(people.length - visible.length).toLocaleString("fa")}
        </span>
      )}
    </div>
  );
}

/** درصد نمایش و مقدار دسترس‌پذیر از یک نسبت واحد به دست می‌آیند. */
export function CircularProgress({
  label,
  value,
  max = 100,
  size = 86,
  tone = "brand",
}: {
  label: string;
  value: number;
  max?: number;
  size?: number;
  tone?: Tone;
}) {
  const pct =
    max > 0 && Number.isFinite(value / max)
      ? Math.max(0, Math.min(100, Math.round((value / max) * 100)))
      : 0;
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      data-tone={tone}
      className="rz-ring"
      style={{
        width: size,
        height: size,
        backgroundImage: "conic-gradient(var(--fg) " + pct + "%,var(--line) 0)",
      }}
    >
      <span>{pct.toLocaleString("fa")}٪</span>
    </span>
  );
}

export function Statistic({
  label,
  value,
  unit,
  change,
  lowerIsBetter = false,
  extra,
}: {
  label: string;
  value: number | string;
  unit?: string;
  change?: number;
  lowerIsBetter?: boolean;
  extra?: ReactNode;
}) {
  const Arrow = (change ?? 0) < 0 ? ArrowDownLeft : ArrowUpRight;
  return (
    <div className="rz-stat">
      <div>
        <small>{label}</small>
        <strong>
          {typeof value === "number" ? value.toLocaleString("fa") : value}
        </strong>{" "}
        {unit}
        {change !== undefined && (
          <span
            className="rz-delta"
            data-tone={
              change === 0
                ? "neutral"
                : change < 0 === lowerIsBetter
                  ? "success"
                  : "danger"
            }
          >
            {change !== 0 && <Arrow aria-hidden />}
            <bdi dir="ltr">
              {change.toLocaleString("fa", { signDisplay: "exceptZero" })}٪
            </bdi>
          </span>
        )}
      </div>
      {extra}
    </div>
  );
}

export function Timeline({
  items,
}: {
  items: readonly {
    id: string;
    title: string;
    description?: ReactNode;
    time?: string;
    tone?: Tone;
    icon?: ReactNode;
  }[];
}) {
  return (
    <ol className="rz-timeline">
      {items.map((i) => (
        <li key={i.id} data-tone={i.tone ?? "brand"}>
          <span aria-hidden>{i.icon ?? <Check />}</span>
          <div>
            <strong>{i.title}</strong>
            {i.description && <div>{i.description}</div>}
          </div>
          <small>{i.time}</small>
        </li>
      ))}
    </ol>
  );
}

export function Descriptions({
  items,
}: {
  items: readonly { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="rz-desc">
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
