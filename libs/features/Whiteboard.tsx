import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  demo,
  names,
  parseBoard,
  layer,
  without,
  zoomAt,
  type Shape,
  type Tool,
} from "../shared/whiteboard";
import { BoardCanvas, fit, type View } from "./BoardCanvas";
import { exportArt } from "./BoardArt";
import "./whiteboard.css";
const paths = {
  select: "M4 3l16 9-7 2-3 7z",
  pan: "M7 12V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8q0 6-7 6-3 0-5-3l-4-6q1-3 4 0z",
  pen: "M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4",
  rect: "M3 5h18v14H3z",
  oval: "M3 12a9 8 0 1 0 18 0 9 8 0 1 0-18 0",
  diamond: "M12 2l10 10-10 10L2 12z",
  arrow: "M4 20L20 4M10 4h10v10",
  text: "M4 7V4h16v3M12 4v16m-4 0h8",
  note: "M4 3h16v12l-6 6H4z M14 21v-6h6",
  erase: "M3 14L14 3l7 7-11 11H9z M7 10l7 7M9 21h13",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  undo: "M8 4L3 9l5 5M3 9h12a6 6 0 0 1 0 12h-3",
  redo: "M16 4l5 5-5 5M21 9H9a6 6 0 0 0 0 12h3",
  fit: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  multi: "M4 4h11v11H4zM10 18v2h10V10h-2",
  grid: "M4 4h16v16H4zM4 12h16M12 4v16",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  );
}
const palette = [
  "#ffe58f",
  "#ffd3de",
  "#dfd7ff",
  "#b3dcff",
  "#a4efda",
  "#ffffff",
];
const key = "roozin.board.1";
function read() {
  try {
    const value = localStorage.getItem(key);
    return { items: value ? parseBoard(value) : demo(), blocked: false };
  } catch {
    return { items: demo(), blocked: true };
  }
}
export default function Whiteboard() {
  const [initial] = useState(read);
  const [items, set] = useState(initial.items),
    [ids, select] = useState<string[]>([]);
  const [past, back] = useState<Shape[][]>([]),
    [future, next] = useState<Shape[][]>([]);
  const [view, setView] = useState<View>({ x: 0, y: 0, z: 1 }),
    [tool, choose] = useState<Tool>("select");
  const [ink, line] = useState("#383653"),
    [color, fill] = useState(palette[0]),
    [weight, size] = useState(3);
  const [grid, dots] = useState(true),
    [multi, multiple] = useState(false),
    [layers, panel] = useState(false);
  const [draft, edit] = useState<Shape>(),
    [error, warn] = useState(""),
    [blocked, block] = useState(initial.blocked),
    [saved, status] = useState(false);
  const svg = useRef<SVGSVGElement>(null),
    file = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const chosen = items.filter((n) => ids.includes(n.id)),
    one = chosen.length === 1 ? chosen[0] : undefined;
  useLayoutEffect(() => {
    setView(fit(svg.current!, items));
  }, []);
  useEffect(() => {
    if (draft) dialog.current?.showModal();
  }, [!!draft]);
  useEffect(() => {
    if (blocked) return;
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, items }));
      status(true);
    } catch {
      status(false);
    }
  }, [items, blocked]);
  function commit(list: Shape[]) {
    if (
      list.length > 600 ||
      list.reduce((s, n) => s + n.points.length, 0) > 100000
    ) {
      warn("ظرفیت تخته تکمیل شده است. خروجی بگیرید.");
      return;
    }
    if (
      list.some(
        (n) =>
          [n.x, n.y, n.w, n.h, n.angle].some(
            (v) => !Number.isFinite(v) || Math.abs(v) > 1e7,
          ) ||
          n.w <= 0 ||
          n.h <= 0,
      )
    ) {
      warn("اندازه یا مکان خارج از محدوده است.");
      return;
    }
    if (items.length === list.length && list.every((n, i) => n === items[i]))
      return;
    back([...past.slice(-39), items]);
    next([]);
    set(list);
    warn("");
    select(ids.filter((id) => list.some((n) => n.id === id)));
  }
  function travel(redo = false) {
    if (redo && future.length) {
      back([...past, items]);
      set(future[0]);
      next(future.slice(1));
    } else if (!redo && past.length) {
      next([items, ...future]);
      set(past.at(-1)!);
      back(past.slice(0, -1));
    }
    select([]);
    warn("");
  }
  function change(patch: Partial<Shape>) {
    if (chosen.length)
      commit(items.map((n) => (ids.includes(n.id) ? { ...n, ...patch } : n)));
  }
  function toolFor(t: Tool) {
    choose(t);
    select([]);
    multiple(false);
  }
  function zoom(factor: number) {
    const el = svg.current!;
    setView(
      zoomAt(
        view,
        { x: el.clientWidth / 2, y: el.clientHeight / 2 },
        view.z * factor,
      ),
    );
  }
  function replace(list: Shape[]) {
    commit(list);
    toolFor("select");
    setView(fit(svg.current!, list));
  }
  async function load(f: File) {
    try {
      if (f.size > 12000000) throw Error();
      replace(parseBoard(await f.text()));
    } catch {
      warn("فایل تخته معتبر نیست یا بیش از ۱۲ مگابایت است.");
    }
  }
  function duplicate() {
    const map = new Map(chosen.map((n) => [n.id, crypto.randomUUID()]));
    const copies = chosen.map((n) => ({
      ...n,
      id: map.get(n.id)!,
      x: n.x + 24,
      y: n.y + 24,
      a: n.a ? (map.get(n.a) ?? n.a) : undefined,
      b: n.b ? (map.get(n.b) ?? n.b) : undefined,
    }));
    commit([...items, ...copies]);
    select(copies.map((n) => n.id));
  }
  function toggle(id: string) {
    select(
      multi
        ? ids.includes(id)
          ? ids.filter((i) => i !== id)
          : [...ids, id]
        : [id],
    );
    choose("select");
  }
  return (
    <div
      className="wb grid min-w-0 gap-3"
      dir="rtl"
      onKeyDown={(e) => {
        if (
          draft ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement
        )
          return;
        if (e.key === "Escape") {
          toolFor("select");
          panel(false);
        }
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          commit(without(items, ids));
        }
        if (e.ctrlKey || e.metaKey) {
          if (e.code === "KeyZ") {
            e.preventDefault();
            travel(e.shiftKey);
          }
          if (e.code === "KeyA") {
            e.preventDefault();
            choose("select");
            select(items.map((n) => n.id));
          }
          if (e.code === "KeyD") {
            e.preventDefault();
            duplicate();
          }
        }
      }}
    >
      <div className="wbHead">
        <div className="wbLogo">
          <Icon name="layers" />
        </div>
        <div className="me-auto">
          <h1>تخته طراحی</h1>
          <small>
            {blocked
              ? "ذخیرهٔ خودکار متوقف است"
              : saved
                ? "ذخیره روی دستگاه"
                : "ذخیره نشد · خروجی بگیرید"}
          </small>
        </div>
        <button onClick={() => replace([])}>تخته خالی</button>
        <button onClick={() => replace(demo())}>نمونه</button>
        <button onClick={() => file.current?.click()}>ورود JSON</button>
        <input
          hidden
          type="file"
          accept=".json,application/json"
          ref={file}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void load(f);
            e.target.value = "";
          }}
        />
        <details>
          <summary>خروجی ↓</summary>
          <div>
            {["png", "svg", "json"].map((ext) => (
              <button
                key={ext}
                onClick={(e) => {
                  e.currentTarget.closest("details")!.open = false;
                  void exportArt(svg.current!, items, ext).catch(() =>
                    warn("ساخت خروجی ممکن نشد."),
                  );
                }}
              >
                {ext.toUpperCase()}
              </button>
            ))}
          </div>
        </details>
      </div>
      {blocked && (
        <div role="alert">
          خواندن تخته قبلی ممکن نشد.
          <button onClick={() => block(false)}>جایگزینی با طرح فعلی</button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="wbTools">
        {(Object.keys(names) as Tool[]).map((t) => (
          <button
            key={t}
            aria-pressed={tool === t}
            title={names[t]}
            aria-label={names[t]}
            onClick={() => toolFor(t)}
          >
            <Icon name={t} />
          </button>
        ))}
        <button
          title="انتخاب چندگانه"
          aria-label="انتخاب چندگانه"
          aria-pressed={multi}
          onClick={() => {
            choose("select");
            multiple(!multi);
          }}
        >
          <Icon name="multi" />
        </button>
        <button
          title="واگرد"
          aria-label="واگرد"
          disabled={!past.length}
          onClick={() => travel()}
        >
          <Icon name="undo" />
        </button>
        <button
          title="انجام دوباره"
          aria-label="انجام دوباره"
          disabled={!future.length}
          onClick={() => travel(true)}
        >
          <Icon name="redo" />
        </button>
        <button aria-pressed={layers} onClick={() => panel(!layers)}>
          <Icon name="layers" />
          لایه‌ها
        </button>
      </div>
      <div className="wbStyle">
        {palette.map((v, i) => (
          <button
            key={v}
            title={["زرد", "صورتی", "بنفش", "آبی", "سبز", "سفید"][i]}
            aria-pressed={(one?.color ?? color) === v}
            style={{ background: v }}
            onClick={() => {
              fill(v);
              change({ color: v });
            }}
          />
        ))}
        <label>
          قلم
          <input
            type="color"
            value={one?.ink ?? ink}
            onChange={(e) => {
              line(e.target.value);
              change({ ink: e.target.value });
            }}
          />
        </label>
        <select
          aria-label="ضخامت قلم"
          value={one?.weight ?? weight}
          onChange={(e) => {
            size(+e.target.value);
            change({ weight: +e.target.value });
          }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1} px
            </option>
          ))}
        </select>
        {chosen.length > 0 && (
          <>
            {one && !["pen", "arrow"].includes(one.kind) && (
              <button onClick={() => edit(one)}>ویرایش متن</button>
            )}
            <button onClick={duplicate}>تکثیر</button>
            <button onClick={() => commit(layer(items, ids, true))}>
              روی همه
            </button>
            <button onClick={() => commit(layer(items, ids, false))}>
              زیر همه
            </button>
            <button
              onClick={() => commit(without(items, ids))}
              className="text-rose-500"
            >
              حذف
            </button>
          </>
        )}
      </div>
      <div className="wbStage">
        <BoardCanvas
          {...{
            items,
            ids,
            tool,
            view,
            svg,
            color,
            ink,
            weight,
            grid,
            multi,
            select,
            commit,
            setView,
            choose,
            edit,
          }}
        />
        {layers && (
          <div className="wbLayers">
            <div className="flex items-center justify-between">
              <strong>لایه‌ها · {items.length.toLocaleString("fa")}</strong>
              <button aria-label="بستن لایه‌ها" onClick={() => panel(false)}>
                ×
              </button>
            </div>
            {items
              .slice()
              .reverse()
              .map((n) => (
                <button
                  key={n.id}
                  aria-pressed={ids.includes(n.id)}
                  onClick={() => toggle(n.id)}
                >
                  <Icon name={n.kind} />
                  <span className="truncate">{n.label || names[n.kind]}</span>
                </button>
              ))}
          </div>
        )}
      </div>
      <div className="wbFoot">
        <button aria-label="بزرگ‌نمایی" onClick={() => zoom(1.25)}>
          ＋
        </button>
        <span>{Math.round(view.z * 100).toLocaleString("fa")}٪</span>
        <button aria-label="کوچک‌نمایی" onClick={() => zoom(0.8)}>
          −
        </button>
        <button
          title="نمایش همه"
          aria-label="نمایش همه"
          onClick={() => setView(fit(svg.current!, items))}
        >
          <Icon name="fit" />
        </button>
        <button
          aria-label="شبکه"
          aria-pressed={grid}
          onClick={() => dots(!grid)}
        >
          <Icon name="grid" />
        </button>
        <small>
          {multi
            ? "برای افزودن یا حذف از انتخاب، روی هر شکل بزنید."
            : tool === "select"
              ? "برای انتخاب گروهی کادر بکشید. دایره برای چرخش و مربع برای تغییر اندازه است."
              : tool === "arrow"
                ? "از یک شکل تا شکل دیگر بکشید تا متصل شوند."
                : names[tool] +
                  " · " +
                  (["note", "text", "erase"].includes(tool)
                    ? "روی بوم بزنید"
                    : "روی بوم بکشید")}
        </small>
      </div>
      <dialog
        ref={dialog}
        onClose={() => edit(undefined)}
        aria-label="ویرایش متن"
      >
        {draft && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const node = { ...draft, label: draft.label.trim() };
              if (node.kind === "text" && !node.label) return;
              commit(
                items.some((n) => n.id === node.id)
                  ? items.map((n) => (n.id === node.id ? node : n))
                  : [...items, node],
              );
              choose("select");
              select([node.id]);
              dialog.current?.close();
            }}
          >
            <strong>متن {names[draft.kind]}</strong>
            <textarea
              autoFocus
              required={draft.kind === "text"}
              aria-label="متن عنصر"
              rows={5}
              maxLength={400}
              value={draft.label}
              onChange={(e) => edit({ ...draft, label: e.target.value })}
            />
            <div className="flex gap-2">
              <button
                className="primary"
                disabled={draft.kind === "text" && !draft.label.trim()}
              >
                ثبت
              </button>
              <button type="button" onClick={() => dialog.current?.close()}>
                انصراف
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
