import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Coins,
  Gauge,
  NotebookPen,
  Table2,
  Timer,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Chart } from "../../shared/ui/Chart";
import { hrefFor } from "../../shared/routes";
import {
  localDay,
  monthRange,
  month,
  ms,
  number,
  formatter,
} from "../../shared/dates";
import { parseRates, source } from "../../shared/marketModel";
import { useTasks } from "../tasks/stores";
import { useItems } from "../expenses/stores";
import { options, type Widget } from "./model";
export const icons = {
  metric: Gauge,
  chart: BarChart3,
  calendar: CalendarDays,
  table: Table2,
  note: NotebookPen,
  tasks: CheckSquare,
  market: Coins,
  timer: Timer,
};
const fa = (n: number) => n.toLocaleString("fa-IR");
const weekday = formatter({ weekday: "short" });
function Countdown({ minutes }: { minutes: number }) {
  const full = minutes * 60;
  const [seconds, left] = useState(full),
    [end, set] = useState(0);
  useEffect(() => {
    if (!end) return;
    const tick = () => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      left(n);
      if (!n) set(0);
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [end]);
  return (
    <div className="dbClock">
      <strong dir="ltr">
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:
        {String(seconds % 60).padStart(2, "0")}
      </strong>
      <div className="dbFlex">
        <button
          onClick={() => {
            if (!seconds) left(full);
            set(end ? 0 : Date.now() + (seconds || full) * 1000);
          }}
        >
          {end ? <Pause /> : <Play />}
          {end
            ? "مکث"
            : !seconds
              ? "شروع دوباره"
              : seconds === full
                ? "شروع"
                : "ادامه"}
        </button>
        <button
          aria-label="بازنشانی تایمر"
          onClick={() => {
            set(0);
            left(full);
          }}
        >
          <RotateCcw />
        </button>
      </div>
      {!seconds && <span role="status">زمان تمام شد</span>}
    </div>
  );
}
function Calendar({ offset }: { offset: number }) {
  const today = localDay();
  const [d, go] = useState(() => (offset ? monthRange(today).end : today));
  const range = monthRange(d);
  return (
    <>
      <div className="dbFlex justify-between">
        <button aria-label="ماه قبل" onClick={() => go(range.start - 1)}>
          <ChevronRight />
        </button>
        <b>{month.format(d * ms)}</b>
        <button aria-label="ماه بعد" onClick={() => go(range.end)}>
          <ChevronLeft />
        </button>
      </div>
      <div className="dbDates">
        {Array.from("شیدسچپج").map((l, i) => (
          <b key={i}>{l}</b>
        ))}
        {Array.from({ length: range.end - range.start }, (_, i) => (
          <span
            key={i}
            style={i === 0 ? { gridColumnStart: range.offset + 1 } : undefined}
            aria-current={range.start + i === today ? "date" : undefined}
          >
            {fa(number(range.start + i))}
          </span>
        ))}
      </div>
    </>
  );
}
function Rate({ index }: { index: number }) {
  const [rate, set] = useState<ReturnType<typeof parseRates>[number]>(),
    [fail, error] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(source, {
          signal: controller.signal,
          credentials: "omit",
          cache: "no-store",
        });
        if (!res.ok) throw Error();
        const item = parseRates(await res.json())[index];
        if (!controller.signal.aborted) {
          set(item);
          error(false);
        }
      } catch {
        if (!controller.signal.aborted) error(true);
      }
    }
    void load();
    const id = setInterval(load, 1800000);
    return () => {
      clearInterval(id);
      controller.abort();
    };
  }, [index]);
  return (
    <div className="grid gap-3">
      {fail && <span role="alert">دریافت نرخ تازه ممکن نشد.</span>}
      {rate ? (
        <>
          <b>{rate.name}</b>
          <strong className="text-xl">{fa(rate.price)} تومان</strong>
          <small>زمان نرخ · {new Date(rate.at).toLocaleString("fa-IR")}</small>
        </>
      ) : (
        !fail && "در حال دریافت…"
      )}
      <a href={hrefFor("market")}>ایران مارکت · جزئیات نرخ‌ها ←</a>
    </div>
  );
}
export function WidgetBody({ w }: { w: Widget }) {
  const { items: tasks, save } = useTasks();
  const expenses = useItems((s) => s.items);
  const today = localDay(),
    done = tasks.filter((t) => t.done).length;
  const sum = (day: number) =>
    expenses.reduce((n, e) => n + (e.day === day ? e.amount : 0), 0);
  switch (w.kind) {
    case "metric": {
      const pct = tasks.length ? Math.round((done * 100) / tasks.length) : 0;
      return (
        <div className="dbMetric">
          <div>
            <strong>
              {fa([pct, tasks.length - done, sum(today), done][w.option])}
              {w.option === 0 ? "٪" : w.option === 2 ? " تومان" : ""}
            </strong>
            <small>{options.metric[w.option]}</small>
          </div>
          {w.option === 0 && (
            <div
              className="dbDonut"
              style={{
                background:
                  "conic-gradient(var(--widget-color) " +
                  pct +
                  "%,var(--line) 0)",
              }}
            >
              <b>
                {fa(done)} / {fa(tasks.length)}
              </b>
            </div>
          )}
        </div>
      );
    }
    case "chart": {
      const week = Array.from({ length: 7 }, (_, i) => today - 6 + i);
      const labels =
        w.option === 2
          ? ["انجام‌شده", "باز"]
          : week.map((n) => weekday.format(n * ms));
      const values =
        w.option === 2
          ? [done, tasks.length - done]
          : w.option === 1
            ? week.map(sum)
            : [18, 32, 24, 48, 39, 54, 46];
      return (
        <Chart
          key={w.option}
          title={options.chart[w.option]}
          labels={labels}
          series={[
            {
              label: ["فعالیت", "تومان", "تعداد"][w.option],
              values,
              color: w.color,
            },
          ]}
          type={w.chart}
        />
      );
    }
    case "tasks": {
      const rows = tasks.filter(
        (t) => w.option === 0 || t.done === (w.option === 2),
      );
      return (
        <div className="dbList">
          {rows.map((t) => (
            <label key={t.id}>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => save({ ...t, done: !t.done })}
              />
              <span className={t.done ? "line-through opacity-60" : ""}>
                {t.title}
              </span>
            </label>
          ))}
          {!rows.length && <p>کاری در این فهرست نیست.</p>}
          <a href={hrefFor("tasks")}>مدیریت کارها ←</a>
        </div>
      );
    }
    case "table":
      return expenses.length ? (
        <table>
          <thead>
            <tr>
              <th>هزینه</th>
              <th>دسته</th>
              <th>تومان</th>
            </tr>
          </thead>
          <tbody>
            {expenses
              .slice()
              .sort((a, b) => (w.option ? b.amount - a.amount : b.day - a.day))
              .slice(0, 30)
              .map((e) => (
                <tr key={e.id}>
                  <td>{e.title}</td>
                  <td>{e.category}</td>
                  <td>{fa(e.amount)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      ) : (
        <a href={hrefFor("expenses")}>ثبت اولین هزینه ←</a>
      );
    case "calendar":
      return <Calendar key={w.option} offset={w.option} />;
    case "note":
      return (
        <p dir="auto" className="whitespace-pre-wrap leading-8">
          {w.content || "برای نوشتن، تنظیمات یادداشت را باز کنید."}
        </p>
      );
    case "timer":
      return <Countdown key={w.minutes} minutes={w.minutes} />;
    case "market":
      return <Rate key={w.option} index={w.option} />;
  }
}
