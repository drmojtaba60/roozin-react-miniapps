import { Chart } from "../../../../shared/ui/Chart";
import { expenseReport, type Period } from "../../services/period";
import {
  formatter,
  localDay,
  month,
  ms,
  dueLabel,
} from "../../../../shared/dates";
import { useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Wallet,
  Receipt,
  Layers,
} from "lucide-react";
import "./expenses.css";
const date = formatter({ day: "numeric", month: "numeric" });
const monthName = formatter({ month: "short" });
const fmt = (n: bigint | number) => n.toLocaleString("fa-IR");
const periods = { day: "روزانه", week: "هفتگی", month: "ماهانه" };
const names = { day: "روز", week: "هفته", month: "ماه" };
const limit = BigInt(Number.MAX_SAFE_INTEGER);
type Props = {
  data: ReturnType<typeof expenseReport>;
  period: Period;
  move: (day: number) => void;
  change: (p: Period) => void;
};
export function ExpenseCharts({ data, period, move, change }: Props) {
  const [style, switchStyle] = useState<"bar" | "area">("bar");
  const { start, end, total, previous, list, categories, trend } = data;
  const diff = total - previous;
  const today = localDay();
  const caption =
    period === "day"
      ? dueLabel.format(start * ms)
      : period === "week"
        ? dueLabel.format(start * ms) + " تا " + dueLabel.format((end - 1) * ms)
        : month.format(start * ms);
  const labels = trend.map((b) =>
    (period === "month" ? monthName : date).format(b.start * ms),
  );
  const top = categories.slice(0, 5);
  if (categories.length > 5)
    top.push([
      "بقیهٔ دسته‌ها",
      categories.slice(5).reduce((sum, [, n]) => sum + n, 0n),
    ]);
  return (
    <>
      <div className="costTools">
        <div className="costTabs" role="group" aria-label="بازهٔ گزارش">
          {(Object.keys(periods) as Period[]).map((p) => (
            <button
              key={p}
              aria-pressed={p === period}
              onClick={() => change(p)}
            >
              {periods[p]}
            </button>
          ))}
        </div>
        <div className="costDate">
          <button
            aria-label={names[period] + " قبل"}
            onClick={() => move(start - 1)}
          >
            <ChevronRight />
          </button>
          <strong aria-live="polite">{caption}</strong>
          <button aria-label={names[period] + " بعد"} onClick={() => move(end)}>
            <ChevronLeft />
          </button>
        </div>
        <button className="costNow" onClick={() => move(today)}>
          امروز
        </button>
      </div>
      <div className="costStats">
        <div>
          <span>
            <Wallet />
            مجموع هزینه‌ها
          </span>
          <strong>
            {fmt(total)} <small>تومان</small>
          </strong>
          <span>
            {diff === 0n
              ? "بدون تغییر"
              : fmt(diff < 0n ? -diff : diff) +
                " تومان " +
                (diff < 0n ? "کمتر" : "بیشتر")}{" "}
            نسبت به {names[period]} قبل
          </span>
        </div>
        <div>
          <span>
            <Receipt />
            تراکنش‌ها
          </span>
          <strong>{fmt(list.length)}</strong>
          <span>
            میانگین هر تراکنش ·{" "}
            {list.length
              ? fmt(
                  (total + BigInt(Math.floor(list.length / 2))) /
                    BigInt(list.length),
                ) + " تومان"
              : "—"}
          </span>
        </div>
        <div>
          <span>
            <Layers />
            پرهزینه‌ترین دسته
          </span>
          <strong>{categories[0]?.[0] ?? "—"}</strong>
          <span>
            {categories.length
              ? fmt(categories[0][1]) +
                " تومان · " +
                fmt(categories.length) +
                " دسته"
              : "بدون هزینه در این بازه"}
          </span>
        </div>
      </div>
      <div className="costGraphs">
        <section>
          <div className="bar">
            <h2>روند هزینه‌ها</h2>
            <div className="costTabs">
              {(["bar", "area"] as const).map((m) => (
                <button
                  key={m}
                  aria-pressed={style === m}
                  onClick={() => switchStyle(m)}
                >
                  {m === "bar" ? "ستونی" : "سطحی"}
                </button>
              ))}
            </div>
          </div>
          {trend.every((b) => b.total <= limit) ? (
            <Chart
              key={period + start}
              type={style}
              integerAxis
              title={
                fmt(trend.length) +
                " " +
                names[period] +
                " منتهی به بازهٔ انتخابی"
              }
              labels={labels}
              formatValue={fmt}
              series={[
                {
                  label: "تومان",
                  color: "#8260e8",
                  values: trend.map((b) => Number(b.total)),
                },
              ]}
              onSelect={(i) => move(trend[i].start)}
            />
          ) : (
            trend.map((b) => (
              <p key={b.start}>
                {dueLabel.format(b.start * ms)} · {fmt(b.total)} تومان
              </p>
            ))
          )}
          <p className="costHint">
            {period === "week" ? "برچسب هر هفته تاریخ شنبه است. " : ""}برای
            مشاهدهٔ تراکنش‌های هر بازه، آن را روی نمودار انتخاب کنید.
          </p>
        </section>
        <section className="costShare">
          <h2>سهم دسته‌ها</h2>
          {!total ? (
            <div className="costEmpty">
              <span />
              <strong>هنوز هزینه‌ای در این بازه ندارید</strong>با ثبت هزینه، سهم
              هر دسته اینجا نمایش داده می‌شود.
            </div>
          ) : total <= limit ? (
            <Chart
              key={period + start}
              type="donut"
              title="سهم دسته‌های هزینه"
              labels={top.map(([c]) => c)}
              formatValue={fmt}
              series={[
                { label: "تومان", values: top.map(([, n]) => Number(n)) },
              ]}
            />
          ) : null}
          {(categories.length > 5 || total > limit) && (
            <details>
              <summary>همهٔ دسته‌ها</summary>
              {categories.map(([c, n]) => (
                <p key={c}>
                  {c} · {fmt(n)} تومان
                </p>
              ))}
            </details>
          )}
        </section>
      </div>
    </>
  );
}
