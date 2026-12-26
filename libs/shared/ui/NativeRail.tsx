import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import { clampRail, railDestination, railLayout } from "./nativeRailModel";

export type NativeRailProps<T extends { id: string }> = {
  title: string;
  items: readonly T[];
  render: (item: T, index: number) => ReactNode;
  compact?: boolean;
  minItemWidth?: number;
  icon?: ReactNode;
  headerAction?: ReactNode;
  dir?: "rtl" | "ltr";
  onPositionChange?: (index: number) => void;
};

export function NativeRail<T extends { id: string }>({
  title,
  items,
  render,
  compact = false,
  minItemWidth,
  icon,
  headerAction,
  dir = "rtl",
  onPositionChange,
}: NativeRailProps<T>) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const rtl = dir === "rtl",
    sign = rtl ? -1 : 1;
  const [width, resize] = useState(0);
  const [index, setIndex] = useState(0);
  const { visible, last, stride } = railLayout(
    width,
    minItemWidth ?? (compact ? 156 : 218),
    minItemWidth === undefined ? (compact ? 6 : 5) : items.length,
    items.length,
  );
  const current = clampRail(index, last);
  const drag = useRef<{
    id: number;
    x: number;
    left: number;
    moving: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const number = (n: number) => n.toLocaleString(rtl ? "fa" : "en");
  const notify = useRef(onPositionChange);
  notify.current = onPositionChange;
  useLayoutEffect(() => {
    const el = viewport.current!;
    const measure = () => resize(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = viewport.current!;
    el.scrollLeft = sign * current * stride;
    setIndex(current);
    // هنگام تغییر اندازه، اولین کارت قابل مشاهده را حفظ می‌کنیم.
  }, [width, last, sign, stride]);
  useLayoutEffect(() => {
    notify.current?.(current);
  }, [current]);

  function scrollTo(position: number) {
    const target = clampRail(position, last);
    viewport.current?.scrollTo({
      left: sign * target * stride,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const p = drag.current;
    if (!p || p.id !== e.pointerId) return;
    drag.current = null;
    const el = e.currentTarget;
    if (p.moving) {
      const target = clampRail((sign * el.scrollLeft) / stride, last);
      el.style.scrollSnapType = "";
      scrollTo(target);
    }
  }
  const control =
    "!size-10 !rounded-full border border-(--line) bg-(--surface) text-(--accent) disabled:opacity-35 disabled:cursor-default";
  return (
    <div
      dir={dir}
      role="region"
      aria-label={title}
      aria-roledescription="اسلایدر"
      className="min-w-0"
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="flex items-center gap-2 !text-lg">
          {icon}
          {title}
          <span className="rounded-full bg-(--tint) text-(--accent) px-2.5 py-0.5 text-xs">
            {number(items.length)}
          </span>
        </h2>
        {headerAction}
        {last > 0 && (
          <div className="flex items-center gap-2">
            <span aria-live="polite" className="text-xs text-(--muted) me-1">
              {number(current + 1)} تا {number(current + visible)} از{" "}
              {number(items.length)}
            </span>
            {[-1, 1].map((delta) => (
              <button
                type="button"
                className={control}
                key={delta}
                aria-label={title + (delta < 0 ? "، قبلی" : "، بعدی")}
                aria-controls={id}
                disabled={delta < 0 ? current === 0 : current === last}
                onClick={() => scrollTo(current + delta)}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                >
                  <path
                    d={delta * sign < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
                  />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
      {!items.length && <p className="py-4">موردی برای نمایش نیست.</p>}
      <div
        id={id}
        ref={viewport}
        tabIndex={last ? 0 : undefined}
        role="group"
        aria-label={title}
        className="flex py-3 snap-x snap-mandatory overflow-x-auto overscroll-x-contain select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_button]:cursor-grab [&_button]:active:cursor-grabbing"
        style={{ gap: 16 }}
        onScroll={(e) =>
          setIndex(
            clampRail((sign * e.currentTarget.scrollLeft) / stride, last),
          )
        }
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || !last) return;
          const target = railDestination(e.key, current, last, visible, rtl);
          if (target === undefined) return;
          e.preventDefault();
          e.currentTarget.focus({ preventScroll: true });
          scrollTo(target);
        }}
        onPointerDown={(e) => {
          suppressClick.current = false;
          if (
            !last ||
            !e.isPrimary ||
            e.button !== 0 ||
            e.pointerType !== "mouse"
          )
            return;
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            left: e.currentTarget.scrollLeft,
            moving: false,
          };
        }}
        onPointerMove={(e) => {
          const p = drag.current;
          if (!p || p.id !== e.pointerId || !(e.buttons & 1)) return;
          const dx = e.clientX - p.x;
          if (!p.moving) {
            if (Math.abs(dx) < 6) return;
            p.moving = true;
            suppressClick.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.style.scrollSnapType = "none";
          }
          e.currentTarget.scrollLeft = p.left - dx;
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (suppressClick.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        {items.map((item, i) => (
          <div
            key={item.id}
            role="group"
            aria-label={number(i + 1) + " از " + number(items.length)}
            className="snap-start shrink-0 min-w-0"
            style={{ width: width ? stride - 16 : "100%" }}
          >
            {render(item, i)}
          </div>
        ))}
      </div>
      {last > 0 && (
        <div className="flex justify-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {Array.from({ length: last + 1 }, (_, i) => (
            <button
              type="button"
              key={i}
              aria-label={title + "، موقعیت " + number(i + 1)}
              aria-current={i === current ? "true" : undefined}
              aria-controls={id}
              onClick={() => scrollTo(i)}
              className="!p-1 !h-6"
            >
              <span
                className={`block rounded-full h-1.5 motion-safe:transition-all ${i === current ? "w-7 bg-(--accent)" : "w-2 bg-(--rz-border)"}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
