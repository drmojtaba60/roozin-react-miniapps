import { useState } from "react";
import { Chart, type ChartProps } from "./ui/Chart";
const modes = {
  area: "سطحی",
  line: "خطی",
  bar: "ستونی",
  pie: "دایره‌ای",
  donut: "حلقه‌ای",
};
const labels = [
  "شنبه",
  "یک‌شنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
const series = [
  { label: "این هفته", values: [18, 32, 24, 48, 39, 54, 46] },
  { label: "هفتهٔ قبل", values: [12, 19, 29, 23, 31, 26, 34] },
];
export function ChartExample() {
  const [mode, setMode] = useState<NonNullable<ChartProps["type"]>>("area");
  return (
    <section className="min-w-0 rounded-3xl border border-(--line) bg-(--surface) p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2>نمودار تعاملی</h2>
          <p className="text-sm text-(--muted)">
            مقایسهٔ هفتگی · داده‌های نمونه
          </p>
        </div>
        <div
          role="group"
          aria-label="نوع نمودار"
          className="flex flex-wrap gap-1 rounded-2xl bg-(--soft) p-1"
        >
          {(Object.keys(modes) as (keyof typeof modes)[]).map((m) => (
            <button
              type="button"
              key={m}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-xl px-4 py-2 text-sm cursor-pointer transition-colors ${mode === m ? "!bg-violet-600 !text-white shadow-sm" : "!bg-transparent"}`}
            >
              {modes[m]}
            </button>
          ))}
        </div>
      </div>
      <Chart
        type={mode}
        title="کارهای انجام‌شده"
        labels={labels}
        series={series}
      />
    </section>
  );
}
