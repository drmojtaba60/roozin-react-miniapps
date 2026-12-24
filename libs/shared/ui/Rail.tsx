import useEmblaCarousel from "embla-carousel-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "./actions";
import "./rail.css";
/** حرکت افقی فقط نمای فهرست را تغییر می‌دهد. ترتیب داده‌ها حتی بعد از کشیدن کارت ثابت است. */
export function Rail<T extends { id: string }>({
  title,
  icon,
  items,
  render,
  compact = false,
}: {
  title: string;
  icon: ReactNode;
  items: readonly T[];
  render: (item: T, index: number) => ReactNode;
  compact?: boolean;
}) {
  const id = useId();
  const [viewport, api] = useEmblaCarousel({
    direction: "rtl",
    align: "start",
    containScroll: "trimSnaps",
    dragFree: false,
    skipSnaps: true,
  });
  const [state, set] = useState({ index: 0, total: 0 });
  useEffect(() => {
    if (!api) return;
    const update = () =>
      set({
        index: api.selectedScrollSnap(),
        total: api.scrollSnapList().length,
      });
    update();
    api.on("select", update).on("reInit", update);
    return () => {
      api.off("select", update).off("reInit", update);
    };
  }, [api]);
  const jump = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div
      role="region"
      aria-label={title}
      aria-roledescription="اسلایدر"
      className="rr"
      data-compact={compact}
      dir="rtl"
    >
      <div className="rr-heading">
        <h2>
          {icon}
          {title}
        </h2>
        <div>
          <IconButton
            label={title + "، قبلی"}
            aria-controls={id}
            disabled={!state.index}
            variant="outline"
            icon={<ChevronRight />}
            onClick={() => api?.scrollPrev(jump())}
          />
          <IconButton
            label={title + "، بعدی"}
            aria-controls={id}
            disabled={state.index >= state.total - 1}
            variant="outline"
            icon={<ChevronLeft />}
            onClick={() => api?.scrollNext(jump())}
          />
        </div>
      </div>
      {!items.length && <p>موردی برای نمایش نیست.</p>}
      <div
        className="rr-window"
        ref={viewport}
        id={id}
        tabIndex={0}
        aria-label={title}
        onKeyDown={(e) => {
          // جهت حرکت کلیدها با ترتیب بصری راست به چپ هماهنگ است.
          if (
            !api ||
            !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
          )
            return;
          e.preventDefault();
          if (e.key === "ArrowLeft") api.scrollNext(jump());
          else if (e.key === "ArrowRight") api.scrollPrev(jump());
          else api.scrollTo(e.key === "Home" ? 0 : state.total - 1, jump());
        }}
      >
        <div className="rr-track">
          {items.map((item, i) => (
            <div
              className="rr-slot"
              key={item.id}
              role="group"
              aria-label={
                (i + 1).toLocaleString("fa") +
                " از " +
                items.length.toLocaleString("fa")
              }
            >
              {render(item, i)}
            </div>
          ))}
        </div>
      </div>
      {state.total > 1 && (
        <div className="rr-controls">
          {Array.from({ length: state.total }, (_, i) => (
            <button
              type="button"
              key={i}
              aria-label={title + "، موقعیت " + (i + 1).toLocaleString("fa")}
              aria-current={state.index === i ? "true" : undefined}
              onClick={() => api?.scrollTo(i, jump())}
            />
          ))}
        </div>
      )}
    </div>
  );
}
