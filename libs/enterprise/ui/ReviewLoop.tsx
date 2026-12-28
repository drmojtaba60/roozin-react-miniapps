import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
type Grab = { id: number; x: number; y: number; delta: number };
export function ReviewLoop({ cards }: { cards: ReactNode[] }) {
  const root = useRef<HTMLDivElement>(null),
    line = useRef<HTMLDivElement>(null),
    grab = useRef<Grab | null>(null);
  const [index, set] = useState(0),
    [columns, resize] = useState(1);
  const n = cards.length,
    wrap = (i: number) => ((i % n) + n) % n;
  const visible = Math.min(columns, n - 1 || 1);
  const distance = () =>
    line.current!.firstElementChild!.getBoundingClientRect().width + 16;
  function shift(delta: number, offset = 0) {
    const el = line.current!;
    const width = distance();
    const from = (1 - delta) * width + offset;
    set((i) => wrap(i + delta));
    el.style.removeProperty("transform");
    el.getAnimations().forEach((a) => a.cancel());
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      el.animate(
        [
          { transform: "translateX(" + from + "px)" },
          { transform: "translateX(" + width + "px)" },
        ],
        { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      resize(entry.contentRect.width >= 580 ? 2 : 1),
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  function end(e: PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    grab.current = null;
    if (e.type === "pointerup" && Math.abs(g.delta) >= 28)
      shift(Math.sign(g.delta), g.delta);
    else shift(0, g.delta);
  }
  return (
    <div
      className="reviewLoop"
      ref={root}
      role="region"
      aria-label="نظرات کاربران"
      aria-roledescription="اسلایدر"
      onKeyDown={(e) => {
        if (n > 1 && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          shift(e.key === "ArrowLeft" ? 1 : -1);
        }
      }}
    >
      {n === 1 ? (
        cards[0]
      ) : (
        <>
          <div
            className="reviewWindow"
            tabIndex={0}
            aria-label="مرور نظرها"
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              line.current!.getAnimations().forEach((a) => a.cancel());
              grab.current = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                delta: 0,
              };
            }}
            onPointerMove={(e) => {
              const g = grab.current;
              if (!g || g.id !== e.pointerId) return;
              const dx = e.clientX - g.x;
              if (!g.delta && Math.abs(dx) < Math.abs(e.clientY - g.y)) return;
              const width = distance();
              g.delta = Math.max(-width, Math.min(width, dx));
              line.current!.style.transform =
                "translateX(" + (width + g.delta) + "px)";
            }}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={(e) => {
              if (e.target === e.currentTarget) end(e);
            }}
          >
            <div ref={line} className="reviewLine" data-cols={visible}>
              {Array.from({ length: visible + 2 }, (_, i) => (
                <div key={i} aria-hidden={i === 0 || i > visible}>
                  {cards[wrap(index + i - 1)]}
                </div>
              ))}
            </div>
          </div>
          <div className="reviewNav">
            <button aria-label="نظر قبلی" onClick={() => shift(-1)}>
              <ArrowRight />
            </button>
            {n <= 8
              ? cards.map((_, i) => (
                  <button
                    className="reviewDot"
                    key={i}
                    aria-label={"نظر " + (i + 1).toLocaleString("fa")}
                    aria-pressed={i === wrap(index)}
                    onClick={() => {
                      if (i === wrap(index + 1)) shift(1);
                      else if (i === wrap(index - 1)) shift(-1);
                      else set(i);
                    }}
                  />
                ))
              : null}
            <span aria-live="polite">
              {(wrap(index) + 1).toLocaleString("fa")} از{" "}
              {n.toLocaleString("fa")}
            </span>
            <button aria-label="نظر بعدی" onClick={() => shift(1)}>
              <ArrowLeft />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
