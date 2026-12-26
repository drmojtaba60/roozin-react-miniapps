import { hrefFor, type Route } from "../../../../shared/routes";
import { useState } from "react";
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
  const max = Math.max(1, ...days.map((d) => d.tasks + d.meetings));
  const percent = (n: number) =>
    tasks.length ? Math.round((n * 100) / tasks.length) : 0;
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
          <h1>یک نگاه به روزت</h1>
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
          <a key={path} href={hrefFor(path)}>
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
      <div className="panels">
        <section className="wide">
          <div className="bar">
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
          </div>
          <div className="key">
            <span>کارهای باز</span>
            <span>ملاقات‌ها</span>
          </div>
          <div className="bars">
            {days.map((d) => {
              const label =
                dueLabel.format(d.day * ms) +
                "، " +
                num(d.tasks) +
                " کار و " +
                num(d.meetings) +
                " ملاقات";
              return (
                <div
                  role="img"
                  tabIndex={0}
                  aria-label={label}
                  title={label}
                  key={d.day}
                >
                  <div className="column">
                    {!!(d.tasks + d.meetings) && (
                      <small>{num(d.tasks + d.meetings)}</small>
                    )}
                    <div style={{ height: (d.meetings / max) * 100 + "%" }} />
                    <div style={{ height: (d.tasks / max) * 100 + "%" }} />
                  </div>
                  {d.day === today ? "امروز" : num(number(d.day))}
                </div>
              );
            })}
          </div>
          {max === 1 && !days.some((d) => d.tasks + d.meetings) && (
            <p>در این بازه برنامه‌ای ثبت نشده است.</p>
          )}
        </section>
        <section>
          <Link path="tasks" title="وضعیت کارها" />
          <div
            className="ring"
            style={{
              background: tasks.length
                ? "conic-gradient(#0eaa94 " +
                  percent(done) +
                  "%,#795be4 0 " +
                  percent(done + remaining) +
                  "%,#eb6882 0)"
                : "var(--soft)",
            }}
          >
            <div>
              <strong>{tasks.length ? num(percent(done)) + "٪" : "—"}</strong>
              <small>انجام‌شده</small>
            </div>
          </div>
          {["انجام‌شده", "باز و غیرمعوق", "عقب‌افتاده"].map((s, i) => (
            <div className="legend" key={s}>
              <span
                style={{ background: ["#0eaa94", "#795be4", "#eb6882"][i] }}
              />
              {s}
              <strong>{num([done, remaining, late][i])}</strong>
            </div>
          ))}
        </section>
        <section>
          <Link path="calendar" title="برنامه‌های نزدیک" />
          {agenda.slice(0, 4).map((a) => (
            <a className="entry" key={a.key} href={a.path}>
              <strong>{a.title}</strong>
              <small>
                {full.format(a.day * ms)} ·{" "}
                {a.time ? a.time.replace(/\d/g, (d) => num(+d)) : "سررسید کار"}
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
        <section>
          <Link path="expenses" title="هزینه‌ها به تفکیک دسته" />
          {[...expenses.totals]
            .sort((a, b) => Number(b[1] - a[1]))
            .slice(0, 4)
            .map(([c, n]) => (
              <div className="entry" key={c}>
                {c}
                <small>{money(n)} تومان</small>
                <progress
                  max={100}
                  value={Number((n * 10000n) / expenses.total) / 100}
                  aria-label={c}
                />
              </div>
            ))}
          {!expenses.total && <p>این ماه هنوز هزینه‌ای ثبت نشده است.</p>}
        </section>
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
