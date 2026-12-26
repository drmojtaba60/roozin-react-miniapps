import type { ReactNode } from "react";
import { Check, Clock3, CircleAlert, Loader } from "lucide-react";
import type { Tone } from "./actions";
import "./timeline.css";

const states = {
  done: { label: "انجام شده", tone: "success", Icon: Check },
  active: { label: "در حال انجام", tone: "brand", Icon: Loader },
  pending: { label: "در انتظار", tone: "neutral", Icon: Clock3 },
  error: { label: "نیاز به بررسی", tone: "danger", Icon: CircleAlert },
} as const;

export type TimelineItem = {
  id: string;
  title: string;
  description?: ReactNode;
  time?: string;
  tone?: Tone;
  icon?: ReactNode;
  status?: keyof typeof states;
};
export type TimelineProps = {
  items: readonly TimelineItem[];
  orientation?: "vertical" | "horizontal";
  variant?: "plain" | "card" | "compact";
  marker?: "icon" | "number" | "dot";
  alternate?: boolean;
  reverse?: boolean;
  dashed?: boolean;
  label?: string;
  onSelect?: (item: TimelineItem) => void;
};

export function Timeline({
  items,
  orientation = "vertical",
  variant = "plain",
  marker = "icon",
  alternate = false,
  reverse = false,
  dashed = false,
  label = "خط زمانی",
  onSelect,
}: TimelineProps) {
  const horizontal = orientation === "horizontal";
  return (
    <div className="rz-history">
      <ol
        aria-label={label}
        className="rz-track"
        data-axis={orientation}
        data-variant={variant}
        data-marker={marker}
        data-alternate={alternate}
        data-dashed={dashed}
        tabIndex={horizontal ? 0 : undefined}
      >
        {(reverse ? [...items].reverse() : items).map((item, index) => {
          const state = item.status && states[item.status];
          const Icon = state ? state.Icon : Check;
          const number = reverse ? items.length - index : index + 1;
          return (
            <li
              key={item.id}
              data-tone={item.tone ?? (state ? state.tone : "brand")}
              data-state={item.status}
              aria-current={item.status === "active" ? "step" : undefined}
            >
              <span className="rz-point" aria-hidden>
                {marker === "icon"
                  ? (item.icon ?? <Icon />)
                  : marker === "number"
                    ? number.toLocaleString("fa")
                    : null}
              </span>
              <div className="rz-event">
                {(item.time || state) && (
                  <div className="rz-event-meta">
                    {item.time && <span>{item.time}</span>}
                    {state && <span>{state.label}</span>}
                  </div>
                )}
                {onSelect ? (
                  <button type="button" onClick={() => onSelect(item)}>
                    {item.title}
                  </button>
                ) : (
                  <strong>{item.title}</strong>
                )}
                {variant !== "compact" && item.description != null && (
                  <div className="rz-event-detail">{item.description}</div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export { Timeline as TimeLien };
