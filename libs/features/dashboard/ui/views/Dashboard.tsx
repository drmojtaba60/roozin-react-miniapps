import { hrefFor, type Route } from "../../../../shared/routes";
import { lazy, Suspense, useState } from "react";
import {
  ArrowUpLeft,
  CalendarDays,
  ListChecks,
  NotebookPen,
  Repeat2,
  Wallet,
  Pin,
  Sun,
} from "lucide-react";
import { num } from "../../../../shared/num";
import { dueLabel, full, ms, number } from "../../../../shared/dates";
import { useDashboard } from "../../hooks/useDashboard";
import "./dashboard.css";
import { expenseBreakdown } from "../../services";
const Chart = lazy(async () => ({
  default: (await import("../../../../shared/ui/Chart")).Chart,
}));
function Link({ path, title }: { path: Route; title: string }) {
  return (
    <a className="panelTitle" href={hrefFor(path)}>
      {title}
      <ArrowUpLeft />
    </a>
  );
}
const money = (n: bigint) => n.toLocaleString("fa");
export function Dashboard() {
  const [length, range] = useState(7);
  const {
    today,
    days,
    done,
    late,
    remaining,
    tasks,
    habits,
    notes,
    agenda,
    expenses,
  } = useDashboard(length);

  const [sample, preview] = useState(false);
  const [style, change] = useState<"bar" | "area">("bar");
  const empty = !tasks.length && !agenda.length && !expenses.total;
  const demo = empty && sample;
  const planned = demo
    ? days.map((d, i) => ({
        ...d,
        tasks: [4, 7, 3, 6, 9, 5, 2, 5, 3, 8, 4, 7, 6, 2][i],
        meetings: [2, 3, 1, 4, 2, 2, 1, 3, 1, 2, 3, 2, 1, 1][i],
      }))
    : days;
  const counts = demo ? [18, 8, 4] : [done, remaining, late];
  const spending = expenseBreakdown(
    demo
      ? new Map([
          ["خانه", 3200000n],
          ["خوراک", 1650000n],
          ["رفت‌وآمد", 940000n],
          ["تفریح", 620000n],
        ])
      : expenses.totals,
  );
  const total = spending.reduce((sum, [, n]) => sum + n, 0n);
  const events = planned.reduce((n, d) => n + d.tasks + d.meetings, 0);
  const completed = habits.filter((h) => h.days.includes(today)).length;
  const cards = [
    [
      "tasks",
      "کارهای باز",
      ListChecks,
      num(remaining + late),
      num(late) + " عقب‌افتاده",
      "#7453dc",
    ],
    [
      "calendar",
      "ملاقات‌های امروز",
      CalendarDays,
      num(days[0].meetings),
      "مشاهدهٔ تقویم",
      "#098578",
    ],
    [
      "habits",
      "عادت‌های امروز",
      Repeat2,
      num(completed) + " از " + num(habits.length),
      "انجام‌شده",
      "#ce671b",
    ],
    [
      "expenses",
      "هزینهٔ این ماه",
      Wallet,
      money(expenses.total),
      "تومان",
      "#3264c8",
    ],
    [
      "notes",
      "یادداشت‌ها",
      NotebookPen,
      num(notes.length),
      num(notes.filter((n) => n.pinned).length) + " سنجاق‌شده",
      "#bf477b",
    ],
  ] as const;
  return (
    <div className="dash">
      <div className="welcome">
        <div>
          <h1>نمای کلی امروز</h1>
          <p>
            {num(days[0].tasks)} کار با سررسید امروز و {num(days[0].meetings)}{" "}
            ملاقات داری.
          </p>
        </div>
        <span>
          <Sun />
          {full.format(today * ms)} ·{" "}
          {dueLabel
            .format(today * ms)
            .split(" ")
            .at(-1)}
        </span>
      </div>
      <div className="stats">
        {cards.map(([path, label, Icon, value, caption, color]) => (
          <a
            key={path}
            style={{ "--tone": color } as React.CSSProperties}
            href={hrefFor(path)}
          >
            <div>
              <i style={{ color, background: color + "14" }}>
                <Icon />
              </i>
              {label}
            </div>
            <strong>{value}</strong>
            <small>
              {caption}
              <ArrowUpLeft />
            </small>
          </a>
        ))}
      </div>

      <div className="reportHeading">
        <h2>{demo ? "نمونهٔ برنامه، کارها و هزینه‌ها" : "گزارش‌ها"}</h2>
        {empty && (
          <button aria-pressed={demo} onClick={() => preview(!sample)}>
            {demo ? "بازگشت به آمار من" : "نمایش گزارش نمونه"}
          </button>
        )}
      </div>
      <Suspense fallback={<p role="status">در حال آماده‌سازی گزارش‌ها…</p>}>
        <div className="panels" key={String(demo)}>
          <section className="wide forecast">
            <div className="reportBar">
              <h2>برنامهٔ پیش رو</h2>
              <div className="period">
                {[7, 14].map((n) => (
                  <button
                    key={n}
                    aria-pressed={length === n}
                    onClick={() => range(n)}
                  >
                    {num(n)} روز
                  </button>
                ))}
              </div>
              <div className="period">
                {(["bar", "area"] as const).map((t) => (
                  <button
                    key={t}
                    aria-pressed={style === t}
                    onClick={() => change(t)}
                  >
                    {t === "bar" ? "ستونی" : "سطحی"}
                  </button>
                ))}
              </div>
            </div>
            {!events && <p>در این بازه برنامه‌ای ثبت نشده است.</p>}
            <Chart
              key={length}
              integerAxis
              initialIndex={0}
              type={style}
              title={num(events) + " مورد در " + num(length) + " روز"}
              labels={planned.map((d, i) => (i ? num(number(d.day)) : "امروز"))}
              series={[
                { label: "کارها", values: planned.map((d) => d.tasks) },
                { label: "ملاقات‌ها", values: planned.map((d) => d.meetings) },
              ]}
            />
          </section>
          <section className="breakdown">
            <Link path="tasks" title="وضعیت کارها" />
            {tasks.length || demo ? (
              <Chart
                type="donut"
                title="تقسیم کارها"
                labels={["انجام‌شده", "باز و غیرمعوق", "عقب‌افتاده"]}
                series={[{ label: "همهٔ کارها", values: counts }]}
              />
            ) : (
              <a className="placeholder" href={hrefFor("tasks")}>
                <ListChecks />
                برای دیدن پیشرفت، اولین کار را ثبت کن.
                <span>رفتن به کارها ←</span>
              </a>
            )}
          </section>
        </div>
        <div className="panels secondary">
          <section>
            <Link path="calendar" title="برنامه‌های نزدیک" />
            {agenda.slice(0, 4).map((a) => (
              <a className="entry" key={a.key} href={a.path}>
                <strong>{a.title}</strong>
                <small>
                  {full.format(a.day * ms)} ·{" "}
                  {a.time
                    ? a.time.replace(/\d/g, (d) => num(+d))
                    : "سررسید کار"}
                </small>
              </a>
            ))}
            {!agenda.length && (
              <p>برای روزهای پیش رو کاری با سررسید یا ملاقاتی ثبت نشده است.</p>
            )}
          </section>
          <section>
            <Link path="habits" title="عادت‌ها در ۷ روز اخیر" />
            {habits.slice(0, 4).map((h) => (
              <div className="entry" key={h.id}>
                {h.title}
                <div className="dots">
                  {Array.from({ length: 7 }, (_, i) => {
                    const d = today - 6 + i,
                      ok = h.days.includes(d),
                      label =
                        full.format(d * ms) + (ok ? " انجام شد" : " ثبت نشده");
                    return (
                      <span
                        key={d}
                        role="img"
                        aria-label={label}
                        title={label}
                        className={ok ? "hit" : ""}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
            {!habits.length && (
              <p>با ثبت اولین عادت، روند هفتگی آن را اینجا ببین.</p>
            )}
          </section>

          <section className="breakdown">
            <Link
              path="expenses"
              title={demo ? "هزینه‌های نمونه" : "هزینه‌های این ماه"}
            />
            {total > 0n ? (
              <>
                {total <= BigInt(Number.MAX_SAFE_INTEGER) ? (
                  <Chart
                    type="pie"
                    formatValue={(n) => n.toLocaleString("fa-IR")}
                    title="سهم دسته‌ها به تومان"
                    labels={spending.map(([c]) => c)}
                    series={[
                      {
                        label: "مبالغ به تومان",
                        values: spending.map(([, n]) => Number(n)),
                      },
                    ]}
                  />
                ) : (
                  spending.map(([c, n]) => (
                    <div key={c} className="entry">
                      {c} · {money(n)} تومان
                    </div>
                  ))
                )}
              </>
            ) : (
              <a className="placeholder" href={hrefFor("expenses")}>
                <Wallet />
                این ماه هنوز هزینه‌ای ثبت نشده است.
                <span>رفتن به هزینه‌ها ←</span>
              </a>
            )}
          </section>
        </div>
      </Suspense>
      <div className="panels">
        <section className="whole">
          <Link path="notes" title="آخرین یادداشت‌ها" />
          <div className="recent">
            {[...notes]
              .sort((a, b) => b.updated - a.updated)
              .slice(0, 3)
              .map((n) => (
                <a href={hrefFor("notes")} key={n.id}>
                  <strong>
                    {n.pinned && <Pin />}
                    {n.title}
                  </strong>
                  <p>{n.body}</p>
                </a>
              ))}
          </div>
          {!notes.length && <p>ایده‌های تازه‌ات را در بخش یادداشت‌ها بنویس.</p>}
        </section>
      </div>
    </div>
  );
}
