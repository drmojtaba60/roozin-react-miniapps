import {
  useRef,
  useState,
  useLayoutEffect,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { GripVertical, Settings2, MoveDiagonal2, Plus } from "lucide-react";
import { arrange, geometry, ordered, reorder, type Widget } from "./model";
import { WidgetBody, icons } from "./Widgets";
type Gesture = {
  id: number;
  startX: number;
  startY: number;
  stride: number;
  widget: Widget;
  resize: boolean;
  centers: number[];
  scroll: number;
};
const place = (w: Widget, narrow: boolean): CSSProperties =>
  ({
    gridColumn: narrow ? "1" : w.x + 1 + " / span " + w.w,
    gridRow: narrow ? "span " + w.h : w.y + 1 + " / span " + w.h,
    "--widget-color": w.color,
  }) as CSSProperties;
export function Canvas({
  items,
  editing,
  commit,
  settings,
  add,
}: {
  items: Widget[];
  editing: boolean;
  commit: (list: Widget[]) => void;
  settings: (w: Widget) => void;
  add: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<Gesture | null>(null);
  const [mobile, size] = useState(false);
  const [preview, paint] = useState<Widget[]>();
  const [cursor, move] = useState({ x: 0, y: 0 });
  const [announcement, speak] = useState("");
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => size(el.clientWidth < 720);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  function start(
    e: PointerEvent<HTMLButtonElement>,
    w: Widget,
    resize: boolean,
  ) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    const el = ref.current!;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      widget: w,
      resize,
      stride: (el.clientWidth + 12) / 12,
      centers: Array.from(el.querySelectorAll<HTMLElement>(".dbTile")).map(
        (node) => {
          const r = node.getBoundingClientRect();
          return r.top + r.height / 2;
        },
      ),
      scroll: window.scrollY,
    };
    move({ x: e.clientX, y: e.clientY });
  }
  function update(e: PointerEvent) {
    const g = drag.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = g.startX - e.clientX,
      dy = e.clientY - g.startY + window.scrollY - g.scroll;
    if (!preview && Math.hypot(dx, dy) < 5) return;
    move({ x: e.clientX, y: e.clientY });
    if (mobile && !g.resize) {
      const y = e.clientY + window.scrollY - g.scroll;
      const index = g.centers.reduce(
        (best, c, i) =>
          Math.abs(y - c) < Math.abs(y - g.centers[best]) ? i : best,
        0,
      );
      paint(reorder(items, g.widget.id, index));
    } else {
      paint(
        arrange(
          items,
          geometry(
            g.widget,
            mobile ? 0 : Math.round(dx / g.stride),
            Math.round(dy / 84),
            g.resize,
          ),
        ),
      );
    }
    if (e.clientY < 65 || e.clientY > innerHeight - 65)
      window.scrollBy(0, e.clientY < 65 ? -22 : 22);
  }
  function end(e: PointerEvent, apply: boolean) {
    if (e.pointerId !== drag.current?.id) return;
    if (apply && preview) commit(preview);
    drag.current = null;
    paint(undefined);
  }
  function handle(w: Widget, resize: boolean) {
    return (
      <button
        type="button"
        className={resize ? "dbResize" : "dbGrip"}
        aria-label={(resize ? "تغییر اندازه " : "جابجایی ") + w.title}
        title={
          resize
            ? "برای تغییر اندازه بکش یا از کلیدهای جهت استفاده کن"
            : "برای جابه‌جایی بکش یا از کلیدهای جهت استفاده کن"
        }
        onPointerDown={(e) => start(e, w, resize)}
        onPointerMove={update}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
        onLostPointerCapture={(e) => end(e, false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            drag.current = null;
            paint(undefined);
            return;
          }
          if (
            !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
          )
            return;
          e.preventDefault();
          const dx =
              Number(e.key === "ArrowLeft") - Number(e.key === "ArrowRight"),
            dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
          const result =
            mobile && !resize
              ? reorder(
                  items,
                  w.id,
                  ordered(items).findIndex((i) => i.id === w.id) + dy,
                )
              : arrange(items, geometry(w, mobile ? 0 : dx, dy, resize));
          commit(result);
          const next = result.find((n) => n.id === w.id)!;
          speak(
            w.title +
              "، ردیف " +
              (next.y + 1) +
              "، ستون " +
              (next.x + 1) +
              "، اندازه " +
              next.w +
              " در " +
              next.h,
          );
        }}
      >
        {resize ? <MoveDiagonal2 /> : <GripVertical />}
      </button>
    );
  }
  const current = preview && drag.current;
  return (
    <>
      <div
        ref={ref}
        style={{ gridTemplateColumns: mobile ? "minmax(0,1fr)" : undefined }}
        className={"dbCanvas " + (editing ? "dbEditing" : "")}
        dir="rtl"
      >
        {ordered(items).map((original) => {
          const w = preview?.find((p) => p.id === original.id) ?? original;
          const Icon = icons[w.kind];
          return (
            <div
              key={w.id}
              style={{
                ...place(w, mobile),
                order: mobile
                  ? preview?.findIndex((p) => p.id === w.id)
                  : undefined,
              }}
              className={
                "dbTile " + (current?.widget.id === w.id ? "dbTarget" : "")
              }
            >
              <header>
                {editing && handle(w, false)}
                <Icon />
                <b>{w.title}</b>
                {editing && (
                  <button
                    aria-label={"تنظیمات " + w.title}
                    onClick={() => settings(w)}
                  >
                    <Settings2 />
                  </button>
                )}
              </header>
              <div className="dbContent">
                <WidgetBody w={w} />
              </div>
              {editing && handle(w, true)}
            </div>
          );
        })}
        {!items.length && (
          <button className="dbEmpty" onClick={add}>
            <Plus />
            افزودن اولین ویجت
          </button>
        )}
      </div>
      {current && (
        <div
          className="dbGhost"
          style={{
            left: Math.max(8, Math.min(innerWidth - 200, cursor.x - 90)),
            top: Math.max(8, cursor.y - 66),
          }}
        >
          {current.resize ? "تغییر اندازه" : "جابه‌جایی"} ·{" "}
          {current.widget.title}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}
