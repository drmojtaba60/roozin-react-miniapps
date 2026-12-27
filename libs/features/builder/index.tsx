import { useState, useRef, useEffect, useReducer } from "react";
import {
  Eye,
  Pencil,
  Undo2,
  Redo2,
  Upload,
  Download,
  Save,
  History as Restore,
  LayoutGrid,
  Plus,
  Copy,
  Trash2,
  PanelsTopLeft,
} from "lucide-react";
import { NativeModal } from "../../shared/ui/NativeModal";
import { Canvas } from "./Canvas";
import { icons } from "./Widgets";
import {
  initial,
  history,
  kinds,
  colors,
  names,
  options,
  insert,
  ordered,
  pack,
  create,
  schema,
  type Board,
  type Widget,
} from "./model";
import "./builder.css";
const key = "roozin-builder-v1";
function read(slot: string) {
  const raw = localStorage.getItem(slot);
  return raw === null ? null : schema.parse(JSON.parse(raw));
}
function boot() {
  try {
    return { board: read(key) ?? initial, blocked: false };
  } catch {
    return { board: initial, blocked: true };
  }
}
function download(board: Board) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(board, null, 2)], { type: "application/json" }),
  );
  a.download = "dashboard.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Builder() {
  const [start] = useState(boot);
  const [state, dispatch] = useReducer(history, {
    past: [],
    board: start.board,
    future: [],
  });
  const { board } = state,
    { widgets } = board;
  const [editing, edit] = useState(true),
    [draft, set] = useState<Widget>(),
    [rename, name] = useState(false);
  const [msg, report] = useState(""),
    [failed, fail] = useState(false),
    [blocked, block] = useState(start.blocked);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (blocked) return;
    try {
      localStorage.setItem(key, JSON.stringify(board));
      fail(false);
    } catch {
      fail(true);
    }
  }, [board, blocked]);
  function commit(list: Widget[]) {
    dispatch({ ...board, widgets: list });
    report("");
  }
  function add(w: Widget) {
    if (widgets.length >= 32) return;
    const next = insert(widgets, w);
    commit(next);
    set(undefined);
    requestAnimationFrame(() =>
      document
        .querySelectorAll(".dbTile")
        [ordered(next).findIndex((n) => n.id === w.id)]?.scrollIntoView({
          block: "nearest",
          behavior: "smooth",
        }),
    );
  }
  function save() {
    try {
      localStorage.setItem(key + ".saved", JSON.stringify(board));
      report("نسخهٔ پشتیبان ذخیره شد.");
    } catch {
      report("ذخیره ممکن نشد. خروجی JSON بگیرید.");
    }
  }
  function restore() {
    try {
      const b = read(key + ".saved");
      if (b) dispatch(b);
      report(b ? "نسخهٔ پشتیبان بازیابی شد." : "هنوز نسخه‌ای ذخیره نشده است.");
    } catch {
      report("خواندن نسخهٔ ذخیره‌شده ممکن نشد.");
    }
  }
  async function upload(f: File) {
    try {
      if (f.size > 300000) throw Error();
      dispatch(schema.parse(JSON.parse(await f.text())));
      report("داشبورد وارد شد. برای برگشت از واگرد استفاده کنید.");
    } catch {
      report("فایل معتبر نیست یا بیش از ۳۰۰ کیلوبایت است.");
    }
  }
  const full = widgets.length >= 32;
  return (
    <div className="db grid min-w-0 gap-4" dir="rtl">
      <div className="dbHero">
        <div>
          <small className="flex items-center gap-2">
            <PanelsTopLeft /> داشبوردساز · {widgets.length.toLocaleString("fa")}{" "}
            ویجت
          </small>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-black">
            {board.title}
            {editing && (
              <button
                aria-label="ویرایش نام داشبورد"
                onClick={() => name(true)}
              >
                <Pencil />
              </button>
            )}
          </h1>
        </div>
        <button onClick={() => edit(!editing)}>
          {editing ? (
            <>
              <Eye />
              نمایش داشبورد
            </>
          ) : (
            <>
              <Pencil />
              ویرایش چیدمان
            </>
          )}
        </button>
      </div>
      {blocked && (
        <div role="alert">
          خواندن چیدمان قبلی ممکن نشد. ذخیرهٔ خودکار متوقف است.{" "}
          <button onClick={() => block(false)}>جایگزینی با چیدمان فعلی</button>
        </div>
      )}
      {failed && (
        <p role="alert">ذخیرهٔ خودکار ناموفق بود. خروجی JSON بگیرید.</p>
      )}
      {editing && (
        <>
          <div className="dbTools">
            <button
              title="واگرد"
              aria-label="واگرد"
              disabled={!state.past.length}
              onClick={() => {
                dispatch("undo");
                report("");
              }}
            >
              <Undo2 />
            </button>
            <button
              title="انجام دوباره"
              aria-label="انجام دوباره"
              disabled={!state.future.length}
              onClick={() => {
                dispatch("redo");
                report("");
              }}
            >
              <Redo2 />
            </button>
            <button onClick={() => commit(pack(ordered(widgets)))}>
              <LayoutGrid />
              مرتب‌سازی
            </button>
            <button onClick={save}>
              <Save />
              ذخیره نسخه
            </button>
            <button onClick={restore}>
              <Restore />
              بازیابی
            </button>
            <button onClick={() => file.current?.click()}>
              <Upload />
              ورود JSON
            </button>
            <input
              hidden
              ref={file}
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
            <button onClick={() => download(board)}>
              <Download />
              خروجی JSON
            </button>
            <button
              onClick={() => {
                dispatch(initial);
                report("نمونه بارگذاری شد.");
              }}
            >
              نمونه
            </button>
            <button disabled={!widgets.length} onClick={() => commit([])}>
              پاک‌سازی
            </button>
          </div>
          <div className="dbShelf">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>{full ? "حداکثر ۳۲ ویجت" : "افزودن ویجت"}</b>
              <small>
                برای جابه‌جایی، دستگیرهٔ بالای کارت و برای تغییر اندازه، گوشهٔ
                پایین را بکشید.
              </small>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
              {kinds.map((kind, i) => {
                const Icon = icons[kind];
                return (
                  <button
                    key={kind}
                    disabled={full}
                    onClick={() => add(create(kind, crypto.randomUUID()))}
                  >
                    <Icon style={{ color: colors[i % 5] }} />
                    {names[kind]}
                    <Plus size={13} />
                  </button>
                );
              })}
            </div>
          </div>
          {msg && <p role="status">{msg}</p>}
        </>
      )}
      <Canvas
        items={widgets}
        editing={editing}
        commit={commit}
        settings={set}
        add={() => {
          edit(true);
          add(create("note", crypto.randomUUID()));
        }}
      />
      {rename && (
        <NativeModal title="نام داشبورد" close={() => name(false)}>
          <form
            className="dbForm"
            onSubmit={(e) => {
              e.preventDefault();
              const title = String(
                new FormData(e.currentTarget).get("title"),
              ).trim();
              if (title) {
                dispatch({ ...board, title });
                name(false);
              }
            }}
          >
            <input
              aria-label="نام"
              name="title"
              defaultValue={board.title}
              maxLength={50}
              required
              pattern=".*\S.*"
            />
            <button>ثبت نام</button>
          </form>
        </NativeModal>
      )}
      {draft && (
        <NativeModal
          title={"تنظیمات " + names[draft.kind]}
          close={() => set(undefined)}
        >
          <form
            className="dbForm"
            onSubmit={(e) => {
              e.preventDefault();
              commit(
                widgets.map((w) =>
                  w.id === draft.id
                    ? { ...draft, title: draft.title.trim() }
                    : w,
                ),
              );
              set(undefined);
            }}
          >
            <label>
              عنوان
              <input
                value={draft.title}
                required
                maxLength={48}
                onChange={(e) => set({ ...draft, title: e.target.value })}
              />
            </label>
            {options[draft.kind].length > 1 && (
              <label>
                محتوا
                <select
                  value={draft.option}
                  onChange={(e) => set({ ...draft, option: +e.target.value })}
                >
                  {options[draft.kind].map((o, i) => (
                    <option key={o} value={i}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {draft.kind === "chart" && (
              <label>
                نوع نمودار
                <select
                  value={draft.chart}
                  onChange={(e) =>
                    set({ ...draft, chart: e.target.value as Widget["chart"] })
                  }
                >
                  {["area", "line", "bar", "pie", "donut"].map((v, i) => (
                    <option key={v} value={v}>
                      {["سطحی", "خطی", "ستونی", "دایره‌ای", "حلقه‌ای"][i]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {draft.kind === "note" && (
              <label>
                متن یادداشت
                <textarea
                  rows={5}
                  value={draft.content}
                  maxLength={2000}
                  onChange={(e) => set({ ...draft, content: e.target.value })}
                />
              </label>
            )}
            {draft.kind === "timer" && (
              <label>
                دقیقه
                <input
                  type="number"
                  min={1}
                  max={120}
                  required
                  value={draft.minutes || ""}
                  onChange={(e) => set({ ...draft, minutes: +e.target.value })}
                />
              </label>
            )}
            <div className="flex gap-3">
              {colors.map((color, i) => (
                <button
                  type="button"
                  key={color}
                  aria-label={["بنفش", "سبز", "نارنجی", "آبی", "صورتی"][i]}
                  aria-pressed={draft.color === color}
                  style={{
                    background: color,
                    width: 34,
                    height: 34,
                    borderRadius: 99,
                  }}
                  onClick={() => set({ ...draft, color })}
                >
                  {draft.color === color ? "✓" : ""}
                </button>
              ))}
            </div>
            <div className="dbFlex flex-wrap">
              <button disabled={!draft.title.trim()}>اعمال تغییرات</button>
              <button
                type="button"
                disabled={full}
                onClick={() =>
                  add({
                    ...widgets.find((w) => w.id === draft.id)!,
                    id: crypto.randomUUID(),
                  })
                }
              >
                <Copy />
                کپی اصل
              </button>
              <button
                type="button"
                onClick={() => {
                  commit(widgets.filter((w) => w.id !== draft.id));
                  set(undefined);
                }}
              >
                <Trash2 />
                حذف
              </button>
            </div>
          </form>
        </NativeModal>
      )}
    </div>
  );
}
