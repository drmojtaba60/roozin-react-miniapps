import { useState } from "react";
import { pieSlices } from "./chartScale";
import type { ChartProps, ChartSeries } from "./Chart";
export type PieChartProps = Omit<ChartProps, "type"> & {
  type?: "pie" | "donut";
  colors?: readonly string[];
};
const palette = [
  "#835ded",
  "#0bb4a0",
  "#ffac48",
  "#ec6286",
  "#4097ed",
  "#bc65cc",
  "#63ae54",
];
const percent = new Intl.NumberFormat("fa-IR", {
  style: "percent",
  maximumFractionDigits: 1,
});
const number = new Intl.NumberFormat("fa-IR");
function Ring({
  row,
  labels,
  type,
  formatValue = number.format,
  onSelect,
  colors = palette,
}: Omit<PieChartProps, "series" | "title"> & { row: ChartSeries }) {
  const [selected, setSelected] = useState<number>();
  const model = pieSlices(row.values);
  if (!model || labels.length !== row.values.length)
    return <p role="status">{row.label} · داده‌های نمودار نامعتبرند</p>;
  if (!model.total)
    return <p role="status">{row.label} · مقداری برای تقسیم وجود ندارد</p>;
  const { total, slices } = model;
  const active =
    selected !== undefined && selected < labels.length
      ? selected
      : row.values.findIndex((v) => v > 0);
  const color = (i: number) =>
    colors[i % colors.length] ?? palette[i % palette.length];
  const donut = type === "donut";
  const select = (i: number) => {
    setSelected(i);
    onSelect?.(i);
  };
  return (
    <div className="min-w-0 rounded-2xl bg-(--soft) p-4">
      <div className="flex justify-between items-center">
        <strong>{row.label}</strong>
        <span className="text-sm">مجموع {formatValue(total)}</span>
      </div>
      <div className="relative mx-auto w-full max-w-60 aspect-square">
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="w-full! h-full!"
        >
          <g transform="rotate(-90 110 110)">
            {slices.map(
              ({ start, share }, i) =>
                share > 0 && (
                  <circle
                    key={i}
                    cx="110"
                    cy="110"
                    r={donut ? 76 : 48}
                    fill="none"
                    pathLength="1"
                    strokeWidth={donut ? 40 : 96}
                    stroke={color(i)}
                    strokeDasharray={share + " 1"}
                    strokeDashoffset={-start}
                    transform={
                      active === i && share < 1
                        ? `translate(${6 * Math.cos(2 * Math.PI * (start + share / 2))} ${6 * Math.sin(2 * Math.PI * (start + share / 2))})`
                        : undefined
                    }
                    className="cursor-pointer"
                    onPointerEnter={() => setSelected(i)}
                    onClick={() => select(i)}
                  />
                ),
            )}
          </g>
        </svg>
        {donut && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <strong className="text-xl">
              {percent.format(slices[active].share)}
            </strong>
            <span className="max-w-[45%] truncate text-sm">
              {labels[active]}
            </span>
          </div>
        )}
      </div>
      <div className="text-center mb-3" aria-live="polite">
        {labels[active]} · {formatValue(row.values[active])} از{" "}
        {formatValue(total)} · {percent.format(slices[active].share)}
      </div>
      <div className="grid gap-1 sm:grid-cols-2">
        {labels.map((label, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === active}
            onClick={() => select(i)}
            onFocus={() => setSelected(i)}
            onPointerEnter={() => setSelected(i)}
            className={`flex gap-2 items-center rounded-xl px-3 py-2 text-sm ${i === active ? "!bg-(--surface) shadow-sm" : "!bg-transparent"}`}
          >
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ background: color(i) }}
            />
            {label}
            <span className="ms-auto">{formatValue(row.values[i])}</span>
            <span className="text-(--muted)">
              {percent.format(slices[i].share)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
export function PieChart({ title, series, ...props }: PieChartProps) {
  return (
    <figure aria-label={title} className="m-0">
      <figcaption className="font-bold py-3">{title}</figcaption>
      {!series.length ? (
        <p role="status">داده‌ای برای نمایش وجود ندارد</p>
      ) : (
        <div className={series.length > 1 ? "grid gap-4 lg:grid-cols-2" : ""}>
          {series.map((row, i) => (
            <Ring key={i} row={row} {...props} />
          ))}
        </div>
      )}
    </figure>
  );
}
export { PieChart as PicChart };
