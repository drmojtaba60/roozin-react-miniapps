import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Feather,
  Quote,
  Star,
  Sun,
  Orbit,
  Waves,
} from "lucide-react";
import { apiError, signalChange, useRefresh } from "../data/profiles";
import {
  mine,
  readCommunity,
  states,
  submitReview,
  type Chapter,
  type Content,
  type Review,
} from "../data/community";
import { Session } from "./Session";
import { ReviewLoop } from "./ReviewLoop";
import { useGrabRail } from "./useGrabRail";
import "./community.css";
const fa = (n: number) => n.toLocaleString("fa", { maximumFractionDigits: 1 });
function Swipe({ label, children }: { label: string; children: ReactNode[] }) {
  const grab = useGrabRail();
  const rail = useRef<HTMLDivElement>(null),
    [index, set] = useState(0);
  const [edges, edge] = useState({ first: true, last: false });
  useEffect(() => {
    const el = rail.current!;
    function measure() {
      const offset = Math.abs(el.scrollLeft),
        step = el.children[0]?.getBoundingClientRect().width + 16;
      set(Math.round(offset / step) || 0);
      edge({
        first: offset < 2,
        last: el.scrollWidth - el.clientWidth - offset < 2,
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [children.length]);
  function shift(d: number) {
    const el = rail.current!;
    el.scrollBy({
      left: d * (el.children[0].getBoundingClientRect().width + 16),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className="storySwipe">
      <div
        className="storyRail"
        data-page-snap=""
        {...grab}
        ref={rail}
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            shift(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {children}
      </div>
      {!(edges.first && edges.last) && (
        <div className="storyNav">
          <button
            aria-label={label + " قبلی"}
            disabled={edges.first}
            onClick={() => shift(1)}
          >
            <ArrowRight />
          </button>
          <div>
            <i
              style={{
                width:
                  (edges.last ? 1 : (index + 1) / children.length) * 100 + "%",
              }}
            />
          </div>
          <button
            aria-label={label + " بعدی"}
            disabled={edges.last}
            onClick={() => shift(-1)}
          >
            <ArrowLeft />
          </button>
        </div>
      )}
    </div>
  );
}
export function ChapterCard({
  chapter: c,
  index,
}: {
  chapter: Chapter;
  index: number;
}) {
  const Icon = { sun: Sun, sea: Waves, sky: Orbit }[c.theme];
  return (
    <article className="aboutChapter" data-theme={c.theme}>
      <div className="chapterArt" aria-hidden="true">
        <Icon />
        <span>{String(index + 1).padStart(2, "0")}</span>
      </div>
      <div>
        <small>دربارهٔ ما ‌ / ‌ فصل {fa(index + 1)}</small>
        <h3>{c.title}</h3>
        <p>{c.body}</p>
      </div>
    </article>
  );
}
export function Voice({ review: r }: { review: Review }) {
  return (
    <article className="voiceCard">
      <div className="voiceAuthor">
        <b>{r.author[0]}</b>
        <div>
          <strong>{r.author}</strong>
          <div aria-label={fa(r.stars) + " از ۵"}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} fill={i <= r.stars ? "currentColor" : "none"} />
            ))}
          </div>
        </div>
        <Quote />
      </div>
      <blockquote>{r.body}</blockquote>
    </article>
  );
}
function Compose({ changed }: { changed: () => void }) {
  const [body, write] = useState(""),
    [stars, rate] = useState(0),
    [busy, lock] = useState(true),
    [error, warn] = useState(""),
    [state, set] = useState(""),
    [ready, allow] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      try {
        const r = await mine(ctrl.signal);
        if (ctrl.signal.aborted) return;
        if (r) {
          write(r.body);
          rate(r.stars);
          set(states[r.state]);
        }
        allow(true);
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      } finally {
        if (!ctrl.signal.aborted) lock(false);
      }
    }
    void load();
    return () => ctrl.abort();
  }, []);
  async function send() {
    lock(true);
    warn("");
    try {
      await submitReview(body.trim(), stars);
      set("نظر شما ثبت شد و در انتظار بررسی است.");
      changed();
      signalChange();
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      lock(false);
    }
  }
  return (
    <form
      className="voiceForm"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {state && <p role="status">{state}</p>}
      <div className="voiceScore">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            type="button"
            key={i}
            aria-label={fa(i) + " ستاره"}
            aria-pressed={i === stars}
            onClick={() => rate(i)}
          >
            <Star fill={i <= stars ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      <label>
        تجربهٔ شما از سایت
        <textarea
          required
          rows={4}
          maxLength={500}
          value={body}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <small>
        نام کوچک، امتیاز و متن پس از تأیید عمومی می‌شوند. ویرایش، نظر قبلی را تا
        تأیید دوباره از نمایش خارج می‌کند.
      </small>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={!ready || busy || !stars || !body.trim()}
      >
        ارسال برای بررسی
      </button>
    </form>
  );
}
export function Community() {
  const [data, set] = useState<Content>(),
    [error, warn] = useState(""),
    [open, toggle] = useState(false),
    [revision, rev] = useState(0);
  const refresh = useCallback(() => rev((i) => i + 1), []);
  useRefresh(refresh);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      try {
        const next = await readCommunity(false, ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(next);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) {
          warn(apiError(e).message);
          set(undefined);
        }
      }
    }
    void load();
    return () => ctrl.abort();
  }, [revision]);
  if (!data)
    return error ? (
      <button onClick={refresh}>تلاش مجدد برای دریافت نظرات و دربارهٔ ما</button>
    ) : null;
  const { reviews, about } = data;
  return (
    <div className="community">
      <section className="voiceWall">
        <div className="voiceTitle">
          <div>
            <h2>از نگاه کاربران</h2>
          </div>
          {!!reviews.length && (
            <span>
              ★{" "}
              {fa(
                reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length,
              )}{" "}
              از ۵ · {fa(reviews.length)} نظر منتشرشده
            </span>
          )}
          <button aria-expanded={open} onClick={() => toggle(!open)}>
            <Feather />
            {open ? "بستن فرم" : "نوشتن نظر"}
          </button>
        </div>
        {open && (
          <Session scope="customer">
            {(user) => <Compose key={user.id} changed={refresh} />}
          </Session>
        )}
        {reviews.length ? (
          <ReviewLoop
            cards={reviews.map((r) => (
              <Voice key={r.id} review={r} />
            ))}
          />
        ) : (
          <p>اولین تجربه را شما بنویسید.</p>
        )}
      </section>
      {about.chapters.length > 0 && (
        <section aria-label="درباره ما">
          <Swipe label="درباره ما">
            {about.chapters.map((chapter, index) => (
              <ChapterCard key={index} chapter={chapter} index={index} />
            ))}
          </Swipe>
        </section>
      )}
    </div>
  );
}
