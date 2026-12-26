import { PieChart } from "./PieChart";
import { useId, useState } from "react";
import { chartScale, type ChartSeries } from "./chartScale";
export type { ChartSeries };
export type ChartProps = {
  integerAxis?: boolean;
  initialIndex?: number;
  title: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  type?: "area" | "line" | "bar" | "pie" | "donut";
  formatValue?: (n: number) => string;
  onSelect?: (index: number) => void;
};
const palette = ["#9071fa", "#12b7a0", "#f19845", "#df5792"];
const number = new Intl.NumberFormat("fa-IR", { maximumSignificantDigits: 5 });
export function Chart({
  title,
  labels,
  series,
  integerAxis,
  initialIndex,
  type = "area",
  formatValue = number.format,
  onSelect,
}: ChartProps) {
  const id = useId();
  const [selected, setSelected] = useState(initialIndex);
  if (type === "pie" || type === "donut")
    return (
      <PieChart {...{ title, labels, series, type, formatValue, onSelect }} />
    );
  const count = labels.length;
  const active =
    selected !== undefined &&
    Number.isInteger(selected) &&
    selected >= 0 &&
    selected < count
      ? selected
      : count - 1;
  const scale = chartScale(series, count, integerAxis);
  if (!scale)
    return (
      <p role="status">
        {title} ·{" "}
        {count && series.length
          ? "داده‌های نمودار نامعتبرند"
          : "داده‌ای برای نمایش وجود ندارد"}
      </p>
    );
  const { ticks, y } = scale;
  const width = Math.max(560, count * 64);
  const step = width / count;
  const x = (i: number) => step * (i + 0.5);
  const zero = y(0);
  const color = (i: number) => series[i].color ?? palette[i % palette.length];
  return (
    <figure aria-label={title} className="m-0 min-w-0">
      <figcaption className="flex flex-wrap items-center gap-3 py-3">
        <strong>{title}</strong>
        <span className="rounded-full bg-(--soft) px-3 py-1 text-sm">
          {labels[active]}
        </span>
        <div className="flex flex-wrap gap-4 ms-auto" aria-live="polite">
          {series.map((s, i) => (
            <span className="flex items-center gap-2 text-sm" key={i}>
              <span
                className="size-3 rounded-full"
                style={{ background: color(i) }}
              />
              {s.label}
              <span className="text-lg font-bold tabular-nums">
                {formatValue(s.values[active])}
              </span>
            </span>
          ))}
        </div>
      </figcaption>
      <div dir="ltr" className="flex gap-3 pt-4 pb-10">
        <div className="relative h-60 text-xs text-(--muted)">
          {ticks.map((n, i) => (
            <div
              key={i}
              className="whitespace-nowrap text-right"
              style={{ height: "25%", transform: "translateY(-.6em)" }}
            >
              {formatValue(n)}
            </div>
          ))}
        </div>
        <div className="relative h-60 flex-1 min-w-0">
          <svg
            className="h-full! w-full! overflow-visible"
            aria-hidden="true"
            viewBox={`0 0 ${width} 100`}
            preserveAspectRatio="none"
          >
            {ticks.map((_, i) => (
              <path
                key={i}
                d={`M0 ${i * 25}H${width}`}
                stroke="currentColor"
                opacity=".15"
                vectorEffect="non-scaling-stroke"
                strokeDasharray="4 5"
              />
            ))}
            <path
              d={`M0 ${zero}H${width}`}
              stroke="currentColor"
              opacity=".3"
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x={active * step}
              width={step}
              height="100"
              fill="currentColor"
              opacity=".045"
            />
            {series.map((s, j) => {
              const points = s.values
                .map((v, i) => x(i) + "," + y(v))
                .join(" ");
              const key = id + "-" + j;
              const bar = (step * 0.72) / series.length;
              return (
                <g key={j} fill={color(j)}>
                  {type === "bar" ? (
                    s.values.map((v, i) => (
                      <rect
                        key={i}
                        x={step * (i + 0.14) + bar * j}
                        y={Math.min(zero, y(v))}
                        width={bar * 0.9}
                        height={Math.abs(zero - y(v))}
                        rx={Math.min(4, bar * 0.2)}
                        ry="1.5"
                        opacity={i === active ? 1 : 0.78}
                      />
                    ))
                  ) : (
                    <>
                      {type === "area" && (
                        <>
                          <defs>
                            <linearGradient
                              id={key}
                              x1="0"
                              x2="0"
                              y1="0"
                              y2="1"
                            >
                              <stop stopColor={color(j)} stopOpacity=".32" />
                              <stop
                                offset="1"
                                stopColor={color(j)}
                                stopOpacity=".02"
                              />
                            </linearGradient>
                          </defs>
                          <polygon
                            points={`${x(0)},${zero} ${points} ${x(count - 1)},${zero}`}
                            fill={`url(#${key})`}
                          />
                        </>
                      )}
                      <polyline
                        points={points}
                        stroke={color(j)}
                        strokeWidth="3"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        fill="none"
                      />
                    </>
                  )}
                </g>
              );
            })}
          </svg>
          {type !== "bar" &&
            series.map((s, j) => (
              <span
                key={j}
                className="absolute size-3 rounded-full border-2 border-(--surface) shadow-md -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                  left: ((active + 0.5) * 100) / count + "%",
                  top: y(s.values[active]) + "%",
                  background: color(j),
                }}
              />
            ))}
          <div className="absolute inset-0 flex">
            {labels.map((label, i) => (
              <button
                key={i}
                type="button"
                aria-label={[
                  label,
                  ...series.map(
                    (s) => s.label + " " + formatValue(s.values[i]),
                  ),
                ].join("، ")}
                aria-pressed={active === i}
                className="relative flex-1 min-w-0 cursor-pointer !bg-transparent !p-0 !border-0 focus-visible:outline-2 focus-visible:outline-(--accent)"
                onFocus={() => setSelected(i)}
                onPointerEnter={() => setSelected(i)}
                onClick={() => {
                  setSelected(i);
                  onSelect?.(i);
                }}
              >
                {i % Math.ceil(count / 7) === 0 && (
                  <span className="absolute top-full left-1/2 -translate-x-1/2 pt-2 text-xs text-(--muted) whitespace-nowrap">
                    {label}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      <details className="text-sm text-(--muted)">
        <summary className="cursor-pointer">جدول داده‌ها</summary>
        <div className="overflow-auto">
          <table className="w-full text-start">
            <thead>
              <tr>
                <th scope="col">بازه</th>
                {series.map((s, j) => (
                  <th scope="col" key={j}>
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((l, i) => (
                <tr key={i}>
                  <th scope="row">{l}</th>
                  {series.map((s, j) => (
                    <td className="text-center" key={j}>
                      {formatValue(s.values[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
