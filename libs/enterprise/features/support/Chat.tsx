import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  ArrowUp,
  Headset,
  ShoppingBag,
  Trash2,
  MessagesSquare,
  PackageSearch,
  Clock,
  Copy,
  Square,
} from "lucide-react";
import { ask, type Reply } from "../../data/assistant";
import { api, apiError } from "../../data/http";
import { money } from "../../data/model";
import { useGrabRail } from "../../ui/useGrabRail";
import "./chat.css";
type Turn = { question: string; answer?: Reply; error?: string };
const starters = [
  ["پیشنهاد خرید", "تا ۳ میلیون تومان چه محصولاتی دارید؟", ShoppingBag],
  ["پیگیری سفارش", "چطور سفارشم را پیگیری کنم؟", PackageSearch],
  ["پاسخ‌گویی", "ساعت پاسخ‌گویی", Clock],
  ["راهنمای فایل", "حداکثر حجم هر فایل چقدر است؟", MessagesSquare],
] as const;
function ReplyCard({ value, shop }: { value: Reply; shop: string }) {
  const grab = useGrabRail();
  const [copied, mark] = useState("");
  return (
    <div className="botAnswer">
      <div className="botLabel">
        <Sparkles />
        مدار <small>{value.source}</small>
        <button
          aria-label="کپی پاسخ"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                [
                  value.text,
                  ...value.products.map(
                    (p) => p.title + " · " + money(p.price),
                  ),
                ].join("\n"),
              );
              mark("کپی شد");
            } catch {
              mark("کپی ممکن نیست");
            }
          }}
        >
          <Copy />
          {copied}
        </button>
      </div>
      <p>{value.text}</p>
      {!!value.products.length && (
        <>
          <div className="botGoods" {...grab}>
            {value.products.map((p) => (
              <article key={p.id}>
                {p.image ? (
                  <img
                    src={api + "catalog/images/" + p.image}
                    alt=""
                    draggable={false}
                  />
                ) : (
                  <ShoppingBag />
                )}
                <strong>{p.title}</strong>
                <small>
                  {p.stock
                    ? p.stock.toLocaleString("fa") + " عدد موجود"
                    : "ناموجود"}{" "}
                  · <bdi>{p.sku}</bdi>
                </small>
                <b>{money(p.price)}</b>
              </article>
            ))}
          </div>
          <a href={shop}>مشاهدهٔ کاتالوگ ←</a>
        </>
      )}
    </div>
  );
}
export default function Chat({
  panel,
}: {
  panel: "admin" | "customer" | "pwa";
}) {
  const [turns, set] = useState<Turn[]>([]),
    [draft, write] = useState(""),
    [busy, lock] = useState(false);
  const current = useRef<AbortController | null>(null),
    feed = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  useEffect(() => () => current.current?.abort(), []);
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);
  async function send(question: string, retry = false) {
    const text = question.trim();
    if (!text || current.current) return;
    const ctrl = new AbortController();
    current.current = ctrl;
    lock(true);
    const base = retry ? turns.slice(0, -1) : turns;
    const previous = base.at(-1)?.answer?.products.map((p) => p.id) ?? [];
    if (question === draft) write("");
    set([...base, { question: text }]);
    try {
      const answer = await ask(text, previous, ctrl.signal);
      if (!ctrl.signal.aborted) set([...base, { question: text, answer }]);
    } catch (e) {
      set([
        ...base,
        {
          question: text,
          error: ctrl.signal.aborted ? "ارسال متوقف شد." : apiError(e).message,
        },
      ]);
    } finally {
      current.current = null;
      lock(false);
    }
  }
  return (
    <section className="madarChat">
      <div className="botHead">
        <div className="botMark">
          <Sparkles />
        </div>
        <div>
          <h1>دستیار مدار</h1>
          <small>راهنمای محلی خرید و پشتیبانی</small>
        </div>
        <a href={"/" + panel + "/support/"}>
          <Headset />
          پشتیبانی
        </a>
        <button
          disabled={!turns.length || busy}
          aria-label="پاک کردن مکالمه"
          onClick={() => {
            if (confirm("این مکالمه پاک شود؟")) {
              set([]);
              write("");
            }
          }}
        >
          <Trash2 />
        </button>
      </div>
      <div ref={feed} className="botFeed" role="log" aria-live="polite">
        {!turns.length && (
          <div className="botWelcome">
            <div className="botOrbit">
              <Sparkles />
            </div>
            <h2>سلام، چطور می‌تونم کمکت کنم؟</h2>
            <p>
              بودجه‌ات را بگو تا از بین کالاهای موجود پیشنهاد بدهم، یا دربارهٔ
              خدمات سایت بپرس.
            </p>
            <div className="botStart">
              {starters.map(([title, q, Icon]) => (
                <button key={q} onClick={() => send(q)}>
                  <Icon />
                  <span>
                    <strong>{title}</strong>
                    <small>{q}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((turn, i) => (
          <div className="botTurn" key={i}>
            <p dir="auto">{turn.question}</p>
            {turn.answer ? (
              <ReplyCard
                value={turn.answer}
                shop={
                  panel === "customer"
                    ? "/customer/"
                    : "/" + panel + "/products/"
                }
              />
            ) : turn.error ? (
              <div role="alert">
                {turn.error}
                {i === turns.length - 1 && (
                  <button onClick={() => send(turn.question, true)}>
                    تلاش مجدد
                  </button>
                )}
              </div>
            ) : (
              <small>در حال بررسی اطلاعات سایت…</small>
            )}
          </div>
        ))}
      </div>
      <div className="botBottom">
        {last?.answer && (
          <div className="botSuggestions">
            {last.answer.suggestions.map((s) => (
              <button key={s} onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <textarea
            aria-label="پیام به دستیار"
            placeholder="مثلاً هدفون استودیو چند تومنه؟"
            rows={2}
            maxLength={600}
            value={draft}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void send(draft);
              }
            }}
          />
          {busy ? (
            <button
              type="button"
              aria-label="توقف"
              onClick={() => current.current?.abort()}
            >
              <Square />
            </button>
          ) : (
            <button disabled={!draft.trim()} aria-label="ارسال پیام">
              <ArrowUp />
            </button>
          )}
        </form>
        <small>
          پاسخ‌ها از اطلاعات عمومی سایت‌اند. گفت‌وگو با خروج از صفحه پاک می‌شود.
        </small>
      </div>
    </section>
  );
}
