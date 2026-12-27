import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Undo2,
  Pencil,
  Trash2,
  FolderPlus,
  CalendarDays,
  Copy,
  ChartNoAxesGantt,
} from "lucide-react";
import { collection, canEdit } from "../shared/storage";
import { NativeModal } from "../shared/ui/NativeModal";
import { DuePicker } from "../shared/DuePicker";
import { localDay } from "../shared/dates";
import {
  project,
  metrics,
  sample,
  change,
  removeTask,
  end,
  type Project,
  type Task,
} from "../shared/ganttModel";
import { Timeline, fa, date } from "./GanttTimeline";
import "./gantt.css";
const useProjects = collection<Project>("roozin-gantt", project);
function TaskForm({
  task,
  items,
  close,
  save,
}: {
  task: Task;
  items: Task[];
  close: () => void;
  save: (list: Task[]) => void;
}) {
  const [t, set] = useState(task),
    [error, warn] = useState(""),
    [deleting, ask] = useState(false);
  const exists = items.some((a) => a.id === t.id);
  const earliest = Math.max(
    t.start,
    ...items.filter((a) => t.after.includes(a.id)).map(end),
  );
  return (
    <NativeModal title={exists ? "ویرایش فعالیت" : "فعالیت جدید"} close={close}>
      <form
        className="gtForm"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const list = change(items, { ...t, title: t.title.trim() });
            save(list);
          } catch {
            warn("این وابستگی یک حلقه می‌سازد. پیش‌نیازها را تغییر دهید.");
          }
        }}
      >
        <label>
          عنوان فعالیت
          <input
            required
            maxLength={80}
            value={t.title}
            onChange={(e) => set({ ...t, title: e.target.value })}
          />
        </label>
        <label>
          مسئول
          <input
            maxLength={48}
            value={t.owner}
            onChange={(e) => set({ ...t, owner: e.target.value })}
          />
        </label>
        <DuePicker
          label="تاریخ شروع"
          clearable={false}
          value={t.start}
          onChange={(d) => d !== undefined && set({ ...t, start: d })}
        />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={t.milestone}
            onChange={(e) =>
              set({
                ...t,
                milestone: e.target.checked,
                days: e.target.checked ? 1 : t.days,
              })
            }
          />
          نقطهٔ عطف یک‌روزه
        </label>
        {!t.milestone && (
          <label>
            مدت به روز
            <input
              type="number"
              min={1}
              max={365}
              required
              value={t.days || ""}
              onChange={(e) => set({ ...t, days: +e.target.value })}
            />
          </label>
        )}
        <label>
          پیشرفت · {fa(t.progress)}٪
          <input
            type="range"
            min={0}
            max={100}
            value={t.progress}
            onChange={(e) => set({ ...t, progress: +e.target.value })}
          />
        </label>
        {items.some((a) => a.id !== t.id) && (
          <fieldset className="grid gap-2 max-h-40 overflow-auto">
            <legend>پیش‌نیازها</legend>
            {items
              .filter((a) => a.id !== t.id)
              .map((a) => (
                <label key={a.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={t.after.includes(a.id)}
                    onChange={(e) =>
                      set({
                        ...t,
                        after: e.target.checked
                          ? [...t.after, a.id]
                          : t.after.filter((id) => id !== a.id),
                      })
                    }
                  />
                  {a.title}
                </label>
              ))}
          </fieldset>
        )}
        <p>
          {earliest > t.start ? "با احتساب پیش‌نیازها · " : ""}
          {date(earliest)} تا {date(earliest + Math.max(1, t.days) - 1)}
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="gtPrimary" disabled={!t.title.trim()}>
            ذخیره فعالیت
          </button>
          {exists && (
            <button
              type="button"
              className="text-rose-500"
              onClick={() =>
                deleting ? save(removeTask(items, t.id)) : ask(true)
              }
            >
              <Trash2 />
              {deleting ? "تأیید حذف و قطع وابستگی‌ها" : "حذف"}
            </button>
          )}
        </div>
      </form>
    </NativeModal>
  );
}
export default function Gantt() {
  const { storage, items, save, remove } = useProjects();
  const [today, day] = useState(() => localDay());
  useEffect(() => {
    const timer = setInterval(() => day(localDay()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [demo, update] = useState(() => sample(today)),
    [id, select] = useState<string>();
  const p =
    id === demo.id
      ? demo
      : (items.find((a) => a.id === id) ?? items[0] ?? demo);
  const isDemo = p === demo;
  const [count, zoom] = useState(21),
    [from, move] = useState(today - 7);
  const [task, edit] = useState<Task>(),
    [modal, open] = useState<"new" | "rename" | "delete" | "copy">();
  const [history, remember] = useState<Project[]>([]);
  const [error, warn] = useState("");
  const rows = p.tasks;
  const stats = metrics(rows, today);
  const first = rows.length ? Math.min(...rows.map((t) => t.start)) : today;
  const last = rows.length ? Math.max(...rows.map(end)) - 1 : today;
  function switchTo(next: Project) {
    select(next.id);
    remember([]);
    warn("");
    open(undefined);
    move(
      next.tasks.length
        ? Math.min(...next.tasks.map((t) => t.start)) - 1
        : today - 1,
    );
  }
  function write(next: Project) {
    if (isDemo) update(next);
    else save(next);
  }
  function commit(tasks: Task[], title = p.title) {
    const next = { ...p, tasks, title };
    if (!project.safeParse(next).success) {
      warn("تاریخ یا تعداد فعالیت‌ها خارج از محدوده است.");
      return;
    }
    if (JSON.stringify(next) !== JSON.stringify(p)) {
      remember((h) => [...h.slice(-29), p]);
      write(next);
    }
    if (task) {
      const changed = tasks.find((t) => t.id === task.id);
      if (changed && (changed.start >= from + count || end(changed) <= from))
        move(changed.start - 1);
    }
    edit(undefined);
    open(undefined);
    warn("");
  }
  if (!canEdit(storage.phase))
    return storage.phase === "loading" ? (
      <p>در حال خواندن پروژه‌ها…</p>
    ) : (
      <div role="alert">
        خواندن پروژه‌ها ناموفق بود.
        <button onClick={() => void storage.retry()}>تلاش دوباره</button>
      </div>
    );
  return (
    <div className="gt grid min-w-0 gap-4" dir="rtl">
      {storage.phase === "unsaved" && (
        <div role="alert">
          ذخیره انجام نشد.
          <button onClick={() => void storage.retry()}>تلاش دوباره</button>
        </div>
      )}
      <div className="gtHero">
        <div>
          <small>
            <ChartNoAxesGantt /> زمان‌بندی پروژه {isDemo ? "· نمونهٔ موقت" : ""}
          </small>
          <h1>{p.title}</h1>
          <small>
            {rows.length
              ? date(first) + " تا " + date(last)
              : "هنوز فعالیتی ثبت نشده"}
          </small>
        </div>
        <div
          className="gtProgress"
          style={{
            background:
              "conic-gradient(#67e8ce " + stats.progress + "%,#ffffff26 0)",
          }}
        >
          <strong>{fa(stats.progress)}٪</strong>
        </div>
        <div className="grid gap-2">
          <strong>
            {fa(stats.complete)} از {fa(rows.length)} فعالیت انجام شده
          </strong>
          <small>
            {fa(stats.late)} عقب‌افتاده ·{" "}
            {fa(rows.filter((t) => t.milestone).length)} نقطهٔ عطف
          </small>
        </div>
      </div>
      <div className="gtTools">
        <select
          aria-label="انتخاب پروژه"
          value={p.id}
          onChange={(e) =>
            switchTo(items.find((a) => a.id === e.target.value) ?? demo)
          }
        >
          <option value={demo.id}>پروژهٔ نمونه</option>
          {items.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>
        <button onClick={() => open("new")}>
          <FolderPlus />
          پروژه جدید
        </button>
        <button onClick={() => open("copy")}>
          <Copy />
          {isDemo ? "ذخیره نمونه" : "ساخت کپی"}
        </button>
        {!isDemo && (
          <>
            <button
              aria-label="ویرایش نام پروژه"
              onClick={() => open("rename")}
            >
              <Pencil />
            </button>
            <button aria-label="حذف پروژه" onClick={() => open("delete")}>
              <Trash2 />
            </button>
          </>
        )}
        <button
          disabled={!history.length}
          onClick={() => {
            write(history.at(-1)!);
            remember(history.slice(0, -1));
          }}
        >
          <Undo2 />
          واگرد
        </button>
        <button
          className="gtPrimary"
          disabled={rows.length >= 150}
          onClick={() =>
            edit({
              id: crypto.randomUUID(),
              title: "",
              owner: "",
              start: today,
              days: 3,
              progress: 0,
              after: [],
              milestone: false,
            })
          }
        >
          <Plus />
          فعالیت جدید
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="gtBox">
        <div className="gtNav">
          <button aria-label="بازه قبل" onClick={() => move(from - count)}>
            <ChevronRight />
          </button>
          <strong>
            {date(from)} تا {date(from + count - 1)}
          </strong>
          <button aria-label="بازه بعد" onClick={() => move(from + count)}>
            <ChevronLeft />
          </button>
          <button onClick={() => move(today - Math.floor(count / 3))}>
            <CalendarDays />
            امروز
          </button>
          <button onClick={() => move(first - 1)}>شروع پروژه</button>
          <div>
            {[7, 21, 35].map((n) => (
              <button
                key={n}
                aria-pressed={count === n}
                onClick={() => {
                  move(from + Math.floor(count / 3) - Math.floor(n / 3));
                  zoom(n);
                }}
              >
                {fa(n)} روز
              </button>
            ))}
          </div>
        </div>
        <Timeline
          key={p.id + ":" + count + ":" + from}
          items={rows}
          today={today}
          from={from}
          count={count}
          edit={edit}
          commit={commit}
          focus={(d) => move(d - 1)}
        />
        {!rows.length && (
          <p className="p-8 text-center">
            با «فعالیت جدید» اولین بازهٔ زمانی را بسازید.
          </p>
        )}
        <div className="gtLegend">
          {[
            "انجام‌شده",
            "در جریان",
            "برنامه‌ریزی‌شده",
            "عقب‌افتاده",
            "نقطهٔ عطف",
          ].map((l, i) => (
            <span
              key={l}
              className={
                ["done", "activeTask", "planned", "late", "milestone"][i]
              }
            >
              {l}
            </span>
          ))}
        </div>
      </div>
      <small>
        برای جابه‌جایی، وسط نوار را بکشید. لبه‌های آن تاریخ شروع و پایان را
        تغییر می‌دهند. فعالیت‌های وابسته در صورت نیاز عقب می‌روند.
      </small>
      {task && (
        <TaskForm
          task={task}
          items={rows}
          close={() => edit(undefined)}
          save={(list) => commit(list)}
        />
      )}
      {modal && (
        <NativeModal
          close={() => open(undefined)}
          title={
            {
              new: "پروژه جدید",
              copy: "ذخیره در پروژه جدید",
              rename: "ویرایش نام پروژه",
              delete: "حذف پروژه",
            }[modal]
          }
        >
          {modal === "delete" ? (
            <>
              <p>«{p.title}» و همهٔ فعالیت‌های آن برای همیشه حذف شوند؟</p>
              <button
                className="text-rose-500"
                onClick={() => {
                  remove(p.id);
                  switchTo(demo);
                }}
              >
                حذف قطعی
              </button>
            </>
          ) : (
            <form
              className="gtForm"
              onSubmit={(e) => {
                e.preventDefault();
                const title = String(
                  new FormData(e.currentTarget).get("title"),
                ).trim();
                if (!title) return;
                if (modal === "rename") commit(rows, title);
                else {
                  const next = {
                    title,
                    id: crypto.randomUUID(),
                    tasks: modal === "copy" ? rows : [],
                  };
                  save(next);
                  switchTo(next);
                }
              }}
            >
              <label>
                نام پروژه
                <input
                  name="title"
                  defaultValue={modal === "new" ? "" : p.title}
                  required
                  pattern=".*\S.*"
                  maxLength={80}
                />
              </label>
              <button className="gtPrimary">ذخیره پروژه</button>
            </form>
          )}
        </NativeModal>
      )}
    </div>
  );
}
