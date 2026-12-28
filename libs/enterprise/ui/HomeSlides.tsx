import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronRight, ChevronLeft, Pause, Play } from "lucide-react";
import { readDeck, slideImage, type Deck, type Panel } from "../data/slides";
import { useRefresh } from "../data/profiles";
import "./slides.css";
const fa = (n: number) => n.toLocaleString("fa");
export function HomeSlides({
  panel,
  action,
  fallback = null,
}: {
  panel: Panel;
  action?: ReactNode;
  fallback?: ReactNode;
}) {
  const [deck, set] = useState<Deck>(),
    [revision, rev] = useState(0);
  useRefresh(useCallback(() => rev((i) => i + 1), []));
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      try {
        const next = await readDeck(panel, ctrl.signal);
        if (!ctrl.signal.aborted) set(next);
      } catch {
        if (!ctrl.signal.aborted) set(undefined);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [panel, revision]);
  return deck?.slides.length ? (
    <Carousel
      key={deck.version}
      panel={panel}
      deck={deck}
      action={action}
      fallback={fallback}
    />
  ) : (
    fallback
  );
}
export function Carousel({
  panel,
  deck,
  action,
  fallback = null,
}: {
  panel: Panel | "admin";
  deck: Deck;
  action?: ReactNode;
  fallback?: ReactNode;
}) {
  const [index, select] = useState(0),
    [paused, pause] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [hover, hold] = useState(false),
    [failed, skip] = useState<number[]>([]);
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);
  const slides = deck.slides.filter((s) => !failed.includes(s.imageId)),
    count = slides.length,
    current = index % count,
    s = slides[current];
  function step(delta: number) {
    select((i) => (i + delta + count) % count);
  }
  useEffect(() => {
    if (count < 2 || paused || hover) return;
    const timer = setInterval(() => {
      if (!document.hidden) select((i) => (i + 1) % count);
    }, deck.seconds * 1000);
    return () => clearInterval(timer);
  }, [count, paused, hover, deck.seconds, index]);
  if (!s) return fallback;
  return (
    <section
      className="homeSlides"
      aria-label="منتخب‌های خانه"
      aria-roledescription="اسلایدشو"
      tabIndex={0}
      onPointerEnter={(e) => hold(e.pointerType === "mouse")}
      onPointerLeave={() => hold(false)}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) pause(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          step(e.key === "ArrowLeft" ? 1 : -1);
        }
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary) {
          touch.current = null;
          return;
        }
        if (e.button !== 0 || (e.target as Element).closest("button,a")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }}
      onLostPointerCapture={(e) => {
        if (e.target === e.currentTarget) touch.current = null;
      }}
      onPointerCancel={() => {
        touch.current = null;
      }}
      onPointerUp={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!start || start.id !== e.pointerId) return;
        const x = e.clientX - start.x;
        if (Math.abs(x) > Math.max(35, Math.abs(e.clientY - start.y) * 1.5))
          step(x > 0 ? 1 : -1);
      }}
    >
      <img
        key={s.imageId}
        alt=""
        draggable={false}
        src={slideImage(panel, s.imageId)}
        onError={() => skip((old) => [...old, s.imageId])}
      />
      <div className="slideCopy" aria-live={paused ? "polite" : "off"}>
        <small>
          منتخب مدار{" "}
          <span>
            ‌ / ‌ {fa(current + 1)} از {fa(count)}
          </span>
        </small>
        <h2>{s.title}</h2>
        {s.subtitle && <p>{s.subtitle}</p>}
        {action}
      </div>
      {count > 1 && (
        <div className="slideControls">
          <button aria-label="اسلاید قبلی" onClick={() => step(-1)}>
            <ChevronRight />
          </button>
          <button
            aria-label={paused ? "پخش خودکار" : "توقف پخش"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <button aria-label="اسلاید بعدی" onClick={() => step(1)}>
            <ChevronLeft />
          </button>
          <div>
            {slides.map((slide, i) => (
              <button
                key={i}
                aria-label={"نمایش " + slide.title}
                aria-pressed={i === current}
                onClick={() => select(i)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
