import { useState, useEffect, useRef } from "react";
import {
  Dumbbell,
  Plus,
  Trash2,
  Pencil,
  Bell,
  CalendarDays,
  Check,
  Timer,
  Activity,
} from "lucide-react";
import {
  schema,
  sample,
  days,
  groups,
  exercises,
  key,
  shift,
  weekday,
  due,
  calendar,
  type Data,
  type Move,
} from "./model";
import "./fitness.css";
const fa = (v: number) => v.toLocaleString("fa-IR");
const dateLabel = (d: Date) =>
  d.toLocaleDateString("fa-IR", { day: "numeric", month: "long" });
const storageKey = "roozin-fitness-v1";
function load() {
  try {
    const raw = localStorage.getItem(storageKey);
    return {
      data: raw ? schema.parse(JSON.parse(raw)) : sample(),
      blocked: false,
    };
  } catch {
    return { data: sample(), blocked: true };
  }
}
function Editor({
  initial,
  close,
  submit,
}: {
  initial: Move;
  close: () => void;
  submit: (m: Move) => void;
}) {
  const [g, group] = useState(initial.group),
    [name, setName] = useState(initial.name);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} onCancel={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          if (name.trim())
            submit({
              ...initial,
              group: g,
              name: name.trim(),
              sets: Number(form.get("sets")),
              reps: Number(form.get("reps")),
            });
        }}
      >
        <h2>{initial.name ? "ویرایش حرکت" : "حرکت جدید"}</h2>
        <label>
          عضلهٔ هدف
          <select
            value={g}
            onChange={(e) => {
              group(+e.target.value);
              setName("");
            }}
          >
            {groups.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <div className="ftRow">
          {exercises[g].map((v) => (
            <button key={v} type="button" onClick={() => setName(v)}>
              {v}
            </button>
          ))}
        </div>
        <label>
          نام حرکت
          <input
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="انتخاب از بالا یا نوشتن نام دلخواه"
          />
        </label>
        <div className="ftPair">
          <label>
            ست
            <input
              name="sets"
              type="number"
              required
              min={1}
              max={20}
              defaultValue={initial.sets}
            />
          </label>
          <label>
            تکرار
            <input
              name="reps"
              type="number"
              required
              min={1}
              max={200}
              defaultValue={initial.reps}
            />
          </label>
        </div>
        <div className="ftRow">
          <button className="ftMain" disabled={!name.trim()}>
            ذخیره حرکت
          </button>
          <button type="button" onClick={close}>
            انصراف
          </button>
        </div>
      </form>
    </dialog>
  );
}
export default function Fitness() {
  const [initial] = useState(load),
    [data, set] = useState<Data>(initial.data),
    [now, tick] = useState(() => new Date()),
    [selected, select] = useState(() => weekday(new Date())),
    [edit, open] = useState<Move>(),
    [notice, announce] = useState(""),
    [error, warn] = useState(""),
    [unsaved, fail] = useState(false);
  const sent = useRef("");
  const first = shift(now, -weekday(now)),
    date = shift(first, selected),
    today = key(date),
    day = data.plan[selected],
    done = data.done[today] ?? [];
  const completed = (i: number) =>
    data.plan[i].moves.filter((m) =>
      data.done[key(shift(first, i))]?.includes(m.id),
    ).length;
  const total = data.plan.reduce((s, d) => s + d.moves.length, 0),
    finished = data.plan.reduce((s, _, i) => s + completed(i), 0),
    pct = total ? Math.round((finished * 100) / total) : 0;
  const enabled = data.plan.some((d) => d.moves.length && d.alert);
  function save(next: Data) {
    set(next);
    if (initial.blocked) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      fail(false);
    } catch {
      fail(true);
    }
  }
  function change(p: Partial<typeof day>) {
    save({
      ...data,
      plan: data.plan.map((d, i) => (i === selected ? { ...d, ...p } : d)),
    });
  }
  useEffect(() => {
    const check = () => tick(new Date());
    const timer = setInterval(check, 10000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  useEffect(() => {
    const id = due(data, now);
    if (!id || sent.current === id) return;
    try {
      if (localStorage.getItem(storageKey + "-last") === id) return;
      localStorage.setItem(storageKey + "-last", id);
    } catch {}
    sent.current = id;
    const body = "وقت تمرین " + days[weekday(now)] + " است";
    announce(body);
    if (
      data.system &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification("روزین ورزش", { body, tag: id });
      } catch {
        warn("اعلان دستگاه در دسترس نیست. از خروجی تقویم استفاده کنید.");
      }
    }
  }, [now, data]);
  async function notifications() {
    warn("");
    if (data.system) {
      save({ ...data, system: false });
      return;
    }
    try {
      if (
        "Notification" in window &&
        (await Notification.requestPermission()) === "granted"
      ) {
        save({ ...data, system: true });
        return;
      }
    } catch {}
    warn("مجوز اعلان دستگاه در دسترس نیست. یادآور داخل صفحه فعال می‌ماند.");
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([calendar(data, new Date())], {
        type: "text/calendar;charset=utf-8",
      }),
    );
    a.download = "roozin-fitness.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  return (
    <div className="ft" dir="rtl">
      <header>
        <div>
          <b>
            <Activity /> روزین ورزش
          </b>
          <h1>برنامهٔ تمرین هفتگی</h1>
          <p>
            {dateLabel(first)} تا {dateLabel(shift(first, 6))} · {fa(finished)}{" "}
            از {fa(total)} حرکت انجام شده
          </p>
        </div>
        <div
          className="ftRing"
          style={{
            background: "conic-gradient(#a9f65d " + pct + "%,#ffffff24 0)",
          }}
        >
          <strong>{fa(pct)}٪</strong>
        </div>
      </header>
      {(initial.blocked || unsaved) && (
        <div role="alert">
          ذخیره‌سازی در دسترس نیست. تغییرات فقط تا بازخوانی صفحه باقی می‌مانند.
        </div>
      )}
      {notice && (
        <div className="ftAlert" role="alert">
          {notice}
          <button onClick={() => announce("")}>متوجه شدم</button>
        </div>
      )}
      <div className="ftDays">
        {data.plan.map((d, i) => (
          <button
            key={i}
            aria-pressed={selected === i}
            onClick={() => select(i)}
          >
            <b>{days[i]}</b>
            <small>
              {weekday(now) === i ? "امروز" : dateLabel(shift(first, i))}
            </small>
            <span>
              {d.moves.length
                ? fa(completed(i)) + " از " + fa(d.moves.length)
                : "استراحت"}
            </span>
          </button>
        ))}
      </div>
      <div className="ftLayout">
        <section>
          <div className="ftRow">
            <h2>تمرین {days[selected]}</h2>
            <button
              className="ftMain"
              onClick={() =>
                open({
                  id: crypto.randomUUID(),
                  name: "",
                  group: 0,
                  sets: 3,
                  reps: 10,
                })
              }
            >
              <Plus />
              افزودن حرکت
            </button>
          </div>
          {!day.moves.length && (
            <p>روز استراحت · برای برنامه‌ریزی این روز یک حرکت اضافه کنید.</p>
          )}
          {day.moves.map((m) => (
            <article key={m.id} data-done={done.includes(m.id)}>
              <button
                className="ftCheck"
                aria-label={"انجام " + m.name}
                aria-pressed={done.includes(m.id)}
                disabled={today > key(now)}
                onClick={() =>
                  save({
                    ...data,
                    done: {
                      ...data.done,
                      [today]: done.includes(m.id)
                        ? done.filter((id) => id !== m.id)
                        : [...done, m.id],
                    },
                  })
                }
              >
                {done.includes(m.id) ? <Check /> : <Dumbbell />}
              </button>
              <div>
                <strong>{m.name}</strong>
                <small>
                  {groups[m.group]} · {fa(m.sets)} ست × {fa(m.reps)} تکرار
                </small>
              </div>
              <button aria-label={"ویرایش " + m.name} onClick={() => open(m)}>
                <Pencil />
              </button>
              <button
                aria-label={"حذف " + m.name}
                onClick={() => {
                  if (confirm("حرکت از برنامه هفتگی حذف شود؟"))
                    change({
                      moves: day.moves.filter((a) => a.id !== m.id),
                      alert: day.moves.length > 1 && day.alert,
                    });
                }}
              >
                <Trash2 />
              </button>
            </article>
          ))}
          <small>
            برنامه هر هفته تکرار می‌شود. ثبت انجام برای امروز و روزهای گذشتهٔ
            همین هفته فعال است.
          </small>
          <h3>توزیع تمرین‌های هفته</h3>
          {groups.map((g, i) => {
            const n = data.plan
              .flatMap((d) => d.moves)
              .filter((m) => m.group === i)
              .reduce((s, m) => m.sets + s, 0);
            return (
              <div className="ftBar" key={g}>
                <span>{g}</span>
                <progress
                  max={Math.max(
                    12,
                    ...groups.map((_, j) =>
                      data.plan
                        .flatMap((d) => d.moves)
                        .filter((m) => m.group === j)
                        .reduce((s, m) => s + m.sets, 0),
                    ),
                  )}
                  value={n}
                />
                <small>{fa(n)} ست</small>
              </div>
            );
          })}
        </section>
        <aside>
          <h2>
            <Bell /> یادآور {days[selected]}
          </h2>
          <label>
            زمان ورزش به وقت دستگاه
            <input
              type="time"
              value={day.time}
              onChange={(e) => {
                if (e.target.value) change({ time: e.target.value });
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={day.alert}
              disabled={!day.moves.length}
              onChange={(e) => change({ alert: e.target.checked })}
            />{" "}
            یادآوری هفتگی این روز
          </label>
          {!day.moves.length && (
            <small>برای فعال‌سازی یک حرکت اضافه کنید.</small>
          )}
          <button aria-pressed={data.system} onClick={notifications}>
            <Bell />
            {data.system
              ? "غیرفعال کردن اعلان دستگاه"
              : "فعال کردن اعلان دستگاه"}
          </button>
          {error && <p role="alert">{error}</p>}
          <small>
            یادآور مرورگر فقط با باز بودن این صفحه و اجرای تایمر کار می‌کند.
            تعلیق تب ممکن است باعث از دست رفتن اعلان شود.
          </small>
          <h3>
            <Timer /> زمان‌های فعال
          </h3>
          {data.plan.map((d, i) =>
            d.alert && d.moves.length ? (
              <button key={i} className="ftTime" onClick={() => select(i)}>
                {days[i]}
                <b dir="ltr">{d.time}</b>
              </button>
            ) : null,
          )}
          {!enabled && <small>هنوز یادآوری تنظیم نشده است.</small>}
          <button disabled={!enabled} className="ftMain" onClick={download}>
            <CalendarDays />
            خروجی تقویم هفته
          </button>
          <small>
            برای یادآوری با صفحهٔ بسته، فایل را در تقویم وارد کنید. پس از تغییر
            برنامه، رویدادهای تقویم خودکار تغییر نمی‌کنند.
          </small>
        </aside>
      </div>
      {edit && (
        <Editor
          initial={edit}
          close={() => open(undefined)}
          submit={(m) => {
            change({
              moves: day.moves.some((a) => a.id === m.id)
                ? day.moves.map((a) => (a.id === m.id ? m : a))
                : [...day.moves, m],
            });
            open(undefined);
          }}
        />
      )}
    </div>
  );
}
