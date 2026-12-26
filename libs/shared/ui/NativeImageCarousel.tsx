import { useEffect, useRef, useState, type PointerEvent } from "react";
import { slideIndex, slideWindow, swipeStep } from "./nativeCarouselModel";

export type NativeImageSlide = {
  id: string;
  src: string;
  alt: string;
  title?: string;
  caption?: string;
  thumbnail?: string;
  position?: string;
  srcSet?: string;
  sizes?: string;
};
export type NativeImageCarouselProps = {
  slides: readonly NativeImageSlide[];
  label: string;
  autoplay?: boolean;
  interval?: number;
  loop?: boolean;
  thumbnails?: boolean;
  onSlideChange?: (index: number) => void;
  initialIndex?: number;
  dir?: "rtl" | "ltr";
  fit?: "cover" | "contain";
  fullscreen?: boolean;
};

const icons = {
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  play: "M7 4v16l13-8Z",
  pause: "M8 5v14M16 5v14",
  expand: "M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6",
  shrink: "M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6",
  missing: "M3 3l18 18M4 8v12h12M9 4h11v12M4 17l5-5",
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}

function Picture({
  slide,
  small = false,
  active = false,
  contain = false,
}: {
  slide: NativeImageSlide;
  small?: boolean;
  active?: boolean;
  contain?: boolean;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const src =
    small && slide.thumbnail && !failed.includes(slide.thumbnail)
      ? slide.thumbnail
      : slide.src;
  if (!src || failed.includes(src))
    return (
      <span
        role="img"
        aria-label={slide.alt}
        className="grid size-full place-content-center justify-items-center gap-2 bg-slate-800 text-white"
      >
        <Icon name="missing" />
        {!small && "تصویر در دسترس نیست"}
      </span>
    );
  return (
    <img
      className={`block size-full ${contain ? "object-contain" : "object-cover"}`}
      alt={small ? "" : slide.alt}
      draggable={false}
      style={{ objectPosition: slide.position }}
      loading={active ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={active ? "high" : "auto"}
      src={src}
      srcSet={small ? undefined : slide.srcSet}
      sizes={small ? undefined : slide.sizes}
      onError={() => setFailed((previous) => [...previous, src])}
    />
  );
}

const glass =
  "!rounded-full !p-0 !size-11 !text-white !bg-slate-950/40 hover:!bg-slate-950/75 backdrop-blur-md ring-1 ring-white/30 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-white";
export function NativeImageCarousel({
  slides,
  label,
  autoplay = false,
  interval = 5500,
  loop = true,
  thumbnails = true,
  onSlideChange,
  initialIndex = 0,
  dir = "rtl",
  fit = "cover",
  fullscreen = true,
}: NativeImageCarouselProps) {
  const count = slides.length;
  const rtl = dir === "rtl";
  const sign = rtl ? -1 : 1;
  const root = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [shift, translate] = useState(0);
  const [position, setPosition] = useState(() =>
    Math.max(0, slideIndex(initialIndex, count, false)),
  );
  // پس از چند دور پیمایش، تغییر حالت حلقه‌ای نباید تصویر انتخاب‌شده را عوض کند.
  const active = slideIndex(position, count, true);
  const cursor = loop ? position : active;
  const last = !loop && active === count - 1;
  const [playing, play] = useState(false);
  const [paused, pause] = useState(false);
  const [visible, show] = useState(true);
  const [full, expand] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const large = full || overlay;
  const dialog = useRef<HTMLDialogElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!overlay) return;
    if (!count) {
      setOverlay(false);
      return;
    }
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, [overlay, count]);
  function closeOverlay() {
    setOverlay(false);
    requestAnimationFrame(() =>
      toggleButton.current?.focus({ preventScroll: true }),
    );
  }
  const callback = useRef(onSlideChange);
  const delay = Number.isFinite(interval) ? Math.max(2000, interval) : 5500;
  const number = (n: number) => n.toLocaleString(rtl ? "fa" : "en");

  useEffect(() => {
    callback.current = onSlideChange;
  }, [onSlideChange]);
  useEffect(() => {
    if (active >= 0) callback.current?.(active);
    const bar = picker.current;
    const item = bar?.children[active] as HTMLElement | undefined;
    if (bar && item) {
      const delta =
        item.getBoundingClientRect().left - bar.getBoundingClientRect().left;
      if (delta < 0 || delta + item.offsetWidth > bar.clientWidth)
        bar.scrollBy({
          left: delta + (item.offsetWidth - bar.clientWidth) / 2,
        });
    }
  }, [active, thumbnails]);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => play(autoplay && !motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [autoplay]);
  useEffect(() => {
    const sync = () => show(!document.hidden);
    const resize = () => expand(document.fullscreenElement === root.current);
    sync();
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("fullscreenchange", resize);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("fullscreenchange", resize);
    };
  }, []);
  useEffect(() => {
    if (!playing || count < 2) return;
    if (last) {
      play(false);
      return;
    }
    if (paused || !visible) return;
    const timer = setTimeout(() => setPosition((p) => p + 1), delay);
    return () => clearTimeout(timer);
  }, [position, count, last, playing, delay, paused, visible]);

  if (!count) return <p>تصویری برای نمایش نیست.</p>;
  const current = slides[active];
  function go(index: number) {
    play(false);
    const next = slideIndex(index, count, loop);
    const delta = next - active;
    const distance =
      loop && Math.abs(delta) > count / 2
        ? delta - Math.sign(delta) * count
        : delta;
    setPosition(loop ? position + distance : next);
  }
  function cancel() {
    drag.current = null;
    translate(0);
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    const step = swipeStep(
      event.clientX - start.x,
      event.clientY - start.y,
      event.currentTarget.clientWidth,
      rtl,
    );
    cancel();
    if (step) go(active + step);
  }
  async function toggleFullscreen() {
    try {
      if (overlay) {
        dialog.current?.close();
        return;
      }
      if (large) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch {
      if (!full) setOverlay(true);
    }
  }
  const carousel = (
    <div
      ref={root}
      dir={dir}
      role="region"
      aria-label={label}
      aria-roledescription="کاروسل تصاویر"
      className={`@container min-w-0 w-full bg-slate-950 text-white shadow-xl overflow-hidden ${large ? "h-full flex flex-col" : "rounded-[26px]"}`}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) play(false);
      }}
      onKeyDown={(e) => {
        if (count < 2 || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === "ArrowLeft") go(active - sign);
        else if (e.key === "ArrowRight") go(active + sign);
        else if (e.key === "Home") go(0);
        else if (e.key === "End") go(count - 1);
        else return;
        e.preventDefault();
      }}
    >
      <div
        className={`relative isolate overflow-hidden ${large ? "flex-1" : "h-[clamp(320px,44cqw,540px)]"}`}
      >
        <div
          className="absolute inset-0 touch-pan-y touch-pinch-zoom select-none cursor-grab active:cursor-grabbing outline-offset-[-5px]"
          tabIndex={count > 1 ? 0 : undefined}
          aria-label={label}
          role="group"
          onMouseEnter={() => pause(true)}
          onMouseLeave={() => pause(false)}
          onPointerDown={(e) => {
            if (count < 2 || !e.isPrimary || e.button !== 0) return;
            play(false);
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const start = drag.current;
            if (!start || start.id !== e.pointerId) return;
            const dx = e.clientX - start.x;
            const edge =
              !loop &&
              ((active === 0 && dx * sign > 0) || (last && dx * sign < 0));
            translate(edge ? dx * 0.15 : dx);
          }}
          onPointerUp={pointerUp}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {slideWindow(cursor, count, loop).map(({ index, offset }) => {
            const slide = slides[index];
            return (
              <div
                key={`${cursor + offset}:${slide.id}:${slide.src}`}
                aria-hidden={offset !== 0}
                className={`absolute inset-0 ${shift ? "" : "motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"}`}
                style={{
                  transform: `translate3d(calc(${offset * sign * 100}% + ${shift}px),0,0)`,
                }}
              >
                <Picture
                  slide={slide}
                  active={!offset}
                  contain={large || fit === "contain"}
                />
              </div>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/5 to-transparent" />
        <div className="absolute top-5 inset-x-5 flex items-center justify-between pointer-events-none">
          <span
            className="rounded-full bg-slate-950/45 backdrop-blur-md ring-1 ring-white/25 px-4 py-2 text-sm tabular-nums"
            aria-live={playing ? "off" : "polite"}
          >
            {number(active + 1)} / {number(count)}
          </span>
          {fullscreen && (
            <button
              type="button"
              className={glass + " pointer-events-auto"}
              aria-label={large ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}
              ref={toggleButton}
              onClick={toggleFullscreen}
            >
              <Icon name={large ? "shrink" : "expand"} />
            </button>
          )}
        </div>
        <div className="absolute bottom-6 inset-x-6 @lg:inset-x-9 flex flex-col @lg:flex-row gap-5 @lg:items-end justify-between pointer-events-none">
          <div className="min-w-0" aria-live={playing ? "off" : "polite"}>
            {current.title && (
              <strong className="text-[clamp(24px,4cqw,46px)] leading-snug line-clamp-2">
                {current.title}
              </strong>
            )}
            {current.caption && (
              <div className="mt-2 text-sm @lg:text-base text-white/90 line-clamp-2">
                {current.caption}
              </div>
            )}
          </div>
          {count > 1 && (
            <div className="flex items-center gap-3 pointer-events-auto self-end">
              <button
                type="button"
                aria-label="تصویر قبلی"
                className={glass}
                disabled={!loop && !active}
                onClick={() => go(active - 1)}
              >
                <Icon name={rtl ? "right" : "left"} />
              </button>
              <button
                type="button"
                className="!rounded-full !size-12 !bg-white !text-slate-950 hover:!bg-violet-100"
                aria-label={playing ? "توقف پخش" : "پخش خودکار"}
                onClick={() => {
                  if (!playing && last) setPosition(0);
                  play(!playing);
                }}
              >
                <Icon name={playing ? "pause" : "play"} />
              </button>
              <button
                type="button"
                aria-label="تصویر بعدی"
                className={glass}
                disabled={last}
                onClick={() => go(active + 1)}
              >
                <Icon name={rtl ? "left" : "right"} />
              </button>
            </div>
          )}
        </div>
      </div>
      {count > 1 && (
        <div
          ref={picker}
          className="flex gap-3 justify-center-safe overflow-x-auto px-5 pt-2 pb-5"
        >
          {slides.map((slide, i) => (
            <button
              type="button"
              key={slide.id}
              aria-current={active === i ? "true" : undefined}
              aria-label={`نمایش تصویر ${number(i + 1)}، ${slide.title || slide.alt}`}
              onClick={() => go(i)}
              className={`!p-0 shrink-0 overflow-hidden motion-safe:transition-all ${thumbnails ? "w-[clamp(60px,13cqw,118px)] aspect-[1.9] !rounded-xl" : "h-3 !rounded-full !bg-white " + (active === i ? "w-9" : "w-3")} ${active === i ? "ring-2 ring-white ring-offset-2 ring-offset-slate-950" : "opacity-55 hover:opacity-100"}`}
            >
              {thumbnails && <Picture key={slide.src} slide={slide} small />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
  return overlay ? (
    <dialog
      ref={dialog}
      onClose={closeOverlay}
      aria-label={label}
      className="!fixed !inset-0 !m-0 !p-0 !border-0 !rounded-none !w-full !h-dvh !max-h-none !max-w-none backdrop:bg-black"
    >
      {carousel}
    </dialog>
  ) : (
    carousel
  );
}
