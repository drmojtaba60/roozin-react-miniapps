import { useEffect, useRef, useState } from "react";
import { ChevronRight, ChevronLeft, ZoomIn, ZoomOut, X } from "lucide-react";
import {
  galleryApi,
  imageUrl,
  initial,
  type Picture,
} from "../../data/gallery";
import { apiError } from "../../data/http";
import { clamp, swipe, zoomLevel } from "./media";
type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const center = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const home = { x: 0, y: 0, scale: 1 };
export function Viewer({
  items,
  index,
  total,
  filters,
  close,
}: {
  items: Picture[];
  index: number;
  total: number;
  filters: typeof initial;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    img = useRef<HTMLImageElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState({ items, index, total, num: filters.page }),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [transform, show] = useState(home),
    current = useRef(home),
    points = useRef(new Map<number, Point>()),
    start = useRef<Point | null>(null),
    tap = useRef<{ time: number; point: Point } | null>(null);
  const request = useRef<AbortController | null>(null);
  const position = (page.num - 1) * filters.size + page.index;
  const picture = page.items[page.index];
  function apply(x: number, y: number, scale: number) {
    const frame = stage.current!,
      image = img.current!;
    const next = {
      x: clamp(
        x,
        Math.max(0, (image.clientWidth * scale - frame.clientWidth) / 2),
      ),
      y: clamp(
        y,
        Math.max(0, (image.clientHeight * scale - frame.clientHeight) / 2),
      ),
      scale,
    };
    current.current = next;
    show(next);
  }
  function zoom(
    value: number,
    anchor: Point = { x: 0, y: 0 },
    shift: Point = { x: 0, y: 0 },
  ) {
    const old = current.current,
      scale = zoomLevel(value),
      ratio = scale / old.scale;
    apply(
      anchor.x + (old.x - anchor.x) * ratio + shift.x,
      anchor.y + (old.y - anchor.y) * ratio + shift.y,
      scale,
    );
  }
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const reset = () => {
      points.current.clear();
      start.current = null;
      apply(0, 0, 1);
    };
    window.addEventListener("resize", reset);
    return () => {
      request.current?.abort();
      dialog.close();
      window.removeEventListener("resize", reset);
    };
  }, []);
  async function move(step: number) {
    const target = position + step;
    if (target < 0 || target >= page.total || request.current) return;
    const num = Math.floor(target / filters.size) + 1;
    const index = target % filters.size;
    warn("");
    points.current.clear();
    start.current = null;
    tap.current = null;
    try {
      let result = { items: page.items, total: page.total };
      if (num !== page.num) {
        const controller = new AbortController();
        request.current = controller;
        wait(true);
        result = await galleryApi.list(
          "customer",
          { ...filters, page: num },
          controller.signal,
        );
        if (controller.signal.aborted) return;
      }
      if (!result.items[index]) {
        warn("فهرست تغییر کرده است. گالری را دوباره باز کنید.");
        return;
      }
      apply(0, 0, 1);
      setPage({ ...result, index, num });
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      request.current = null;
      wait(false);
    }
  }
  function relative(point: Point) {
    const box = stage.current!.getBoundingClientRect();
    return {
      x: point.x - box.left - box.width / 2,
      y: point.y - box.top - box.height / 2,
    };
  }
  function point(e: React.PointerEvent) {
    return { x: e.clientX, y: e.clientY };
  }
  function end(e: React.PointerEvent) {
    if (!points.current.delete(e.pointerId)) return;
    const origin = start.current;
    start.current = null;
    if (!origin || points.current.size || e.type !== "pointerup") return;
    const last = point(e),
      now = performance.now();
    if (distance(last, origin) < 10) {
      if (
        tap.current &&
        now - tap.current.time < 320 &&
        distance(last, tap.current.point) < 36
      ) {
        zoom(current.current.scale > 1 ? 1 : 2.5, relative(last));
        tap.current = null;
      } else tap.current = { time: now, point: last };
    } else if (current.current.scale === 1) {
      const direction = swipe(last.x - origin.x, last.y - origin.y);
      if (direction) void move(direction);
    }
  }
  return (
    <dialog
      className="imageTheater"
      ref={ref}
      aria-label="نمایش تمام صفحه"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") void move(1);
        if (e.key === "ArrowRight") void move(-1);
        if (e.key === "+") zoom(transform.scale + 0.5);
        if (e.key === "-") zoom(transform.scale - 0.5);
      }}
    >
      <div className="theaterBar">
        <button aria-label="بستن" onClick={close}>
          <X />
        </button>
        <span aria-live="polite">
          {(position + 1).toLocaleString("fa")} از{" "}
          {page.total.toLocaleString("fa")}
        </span>
        <button
          aria-label="کوچک‌نمایی"
          disabled={transform.scale <= 1}
          onClick={() => zoom(transform.scale - 0.5)}
        >
          <ZoomOut />
        </button>
        <button aria-label="بازنشانی زوم" onClick={() => zoom(1)}>
          {Math.round(transform.scale * 100).toLocaleString("fa")}٪
        </button>
        <button
          aria-label="بزرگ‌نمایی"
          disabled={transform.scale >= 5}
          onClick={() => zoom(transform.scale + 0.5)}
        >
          <ZoomIn />
        </button>
      </div>
      <div
        className="imageStage"
        ref={stage}
        onPointerDown={(e) => {
          if (e.button !== 0 || points.current.size >= 2) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          points.current.set(e.pointerId, point(e));
          start.current = points.current.size === 1 ? point(e) : null;
          if (!start.current) tap.current = null;
        }}
        onPointerMove={(e) => {
          const active = points.current,
            old = active.get(e.pointerId);
          if (!old) return;
          const [a, b] = active.values(),
            next = point(e);
          active.set(e.pointerId, next);
          if (b) {
            const [c, d] = active.values(),
              before = center(a, b),
              after = center(c, d);
            zoom(
              (current.current.scale * distance(c, d)) /
                Math.max(1, distance(a, b)),
              relative(before),
              { x: after.x - before.x, y: after.y - before.y },
            );
          } else if (current.current.scale > 1) {
            const t = current.current;
            apply(t.x + next.x - old.x, t.y + next.y - old.y, t.scale);
          }
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <img
          key={picture.id}
          ref={img}
          draggable={false}
          src={imageUrl("customer", picture)}
          alt={picture.name}
          onLoad={() => apply(0, 0, 1)}
          onError={() => warn("تصویر دریافت نشد.")}
          style={{
            transform:
              "translate(" +
              transform.x +
              "px," +
              transform.y +
              "px) scale(" +
              transform.scale +
              ")",
          }}
        />
      </div>
      <div className="theaterBar">
        <button
          aria-label="تصویر قبلی"
          disabled={busy || position === 0}
          onClick={() => move(-1)}
        >
          <ChevronRight />
        </button>
        <div>
          <strong>{picture.name}</strong>
          <small>
            {picture.category} ·{" "}
            {busy
              ? "در حال دریافت…"
              : error || picture.description || "برای زوم دو بار لمس کنید"}
          </small>
        </div>
        <button
          aria-label="تصویر بعدی"
          disabled={busy || position + 1 >= page.total}
          onClick={() => move(1)}
        >
          <ChevronLeft />
        </button>
      </div>
    </dialog>
  );
}
