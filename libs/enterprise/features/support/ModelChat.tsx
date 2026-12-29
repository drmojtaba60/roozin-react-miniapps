import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  History,
  Plus,
  Search,
  RefreshCw,
  MessagesSquare,
  ShoppingBag,
  ShieldCheck,
} from "lucide-react";
import { Session } from "../../ui/Session";
import { useContext } from "react";
import { DockedChat } from "../../shell";
import { apiError } from "../../data/http";
import {
  modelStatus,
  sendMessage,
  history,
  localDay,
  type Exchange,
  type Role,
} from "../../data/conversations";
import LocalChat from "./Chat";
import "./model.css";

const format = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium",
  timeStyle: "medium",
});
const labels = {
  pending: "منتظر پاسخ",
  failed: "خطای سرویس مدل",
  timeout: "پایان مهلت پاسخ",
  cancelled: "لغو شده",
  interrupted: "ارتباط قطع شد",
  ok: "پاسخ داده شد",
};
function Pair({ item }: { item: Exchange }) {
  return (
    <article className="aiPair">
      <div>
        <strong>
          {item.name} · شناسه {item.memberId.toLocaleString("fa")}
        </strong>
        <time>{format.format(item.asked)}</time>
      </div>
      <p dir="auto">{item.prompt}</p>
      <div>
        <strong>
          <Sparkles />
          {item.model}
        </strong>
        <time>{item.finished && format.format(item.finished)}</time>
      </div>
      <p dir="auto" data-state={item.status}>
        {item.answer ?? labels[item.status]}
      </p>
    </article>
  );
}
const blank = { user: "", from: "", until: "", prompt: "", answer: "" };
function Archive({
  role,
  audit,
  resume,
}: {
  role: Role;
  audit: boolean;
  resume: (item: Exchange) => void;
}) {
  const [filter, change] = useState(blank),
    [query, apply] = useState({ ...blank, page: 1 });
  const [data, set] = useState<{ items: Exchange[]; total: number }>(),
    [error, warn] = useState("");
  useEffect(() => {
    const ctrl = new AbortController();
    set(undefined);
    warn("");
    async function load() {
      try {
        const result = await history(
          role,
          audit,
          {
            ...query,
            from: localDay(query.from),
            until: localDay(query.until, true),
          },
          ctrl.signal,
        );
        if (!ctrl.signal.aborted) set(result);
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [role, audit, query]);
  return (
    <>
      <form
        className="aiFilters"
        onSubmit={(e) => {
          e.preventDefault();
          apply({ ...filter, page: 1 });
        }}
      >
        {(
          [
            ["user", "نام، ایمیل یا شناسهٔ کاربر"],
            ["from", "از تاریخ"],
            ["until", "تا تاریخ"],
            ["prompt", "متن درخواست"],
            ["answer", "متن پاسخ مدل"],
          ] as const
        ).map(([key, title]) =>
          key === "user" && !audit ? null : (
            <label key={key}>
              {title}
              <input
                type={key === "from" || key === "until" ? "date" : "search"}
                maxLength={key === "user" ? 150 : 300}
                min={key === "until" ? filter.from : undefined}
                value={filter[key]}
                onChange={(e) => change({ ...filter, [key]: e.target.value })}
              />
            </label>
          ),
        )}
        <div>
          <button className="primary">
            <Search />
            جست‌وجو
          </button>
          <button
            type="button"
            onClick={() => {
              change(blank);
              apply({ ...blank, page: 1 });
            }}
          >
            پاک کردن
          </button>
        </div>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">دریافت تاریخچه…</p>
      ) : (
        <>
          <div className="aiRow">
            <h2>{data.total.toLocaleString("fa")} درخواست</h2>
            <button aria-label="بازخوانی" onClick={() => apply({ ...query })}>
              <RefreshCw />
            </button>
          </div>
          {!data.total && (
            <p className="quietState">گفت‌وگویی با این مشخصات پیدا نشد.</p>
          )}
          {data.items.map((item) => (
            <div key={item.id} className="aiRecord">
              <Pair item={item} />
              {!audit && (
                <button onClick={() => resume(item)}>ادامهٔ گفتگو</button>
              )}
            </div>
          ))}
          <div className="aiRow">
            <button
              disabled={query.page <= 1}
              onClick={() => apply({ ...query, page: query.page - 1 })}
            >
              قبلی
            </button>
            صفحهٔ {query.page.toLocaleString("fa")}
            <button
              disabled={query.page * 20 >= data.total}
              onClick={() => apply({ ...query, page: query.page + 1 })}
            >
              بعدی
            </button>
          </div>
        </>
      )}
    </>
  );
}
function Conversation({ role, thread }: { role: Role; thread: string }) {
  const [items, set] = useState<Exchange[]>([]),
    [text, write] = useState(""),
    [pending, wait] = useState(""),
    [error, warn] = useState("");
  const [info, configure] = useState<{ ready: boolean; model: string }>(),
    [revision, reload] = useState(0);
  const current = useRef<AbortController | null>(null),
    feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    warn("");
    async function load() {
      try {
        const [state, log] = await Promise.all([
          modelStatus(role, ctrl.signal),
          history(role, false, { thread, page: 1 }, ctrl.signal),
        ]);
        if (!ctrl.signal.aborted) {
          configure(state);
          set(log.items.reverse());
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }
    void load();
    async function refreshModel() {
      try {
        const status = await modelStatus(role, ctrl.signal);
        if (!ctrl.signal.aborted) configure(status);
      } catch {
        // A temporary connection failure must not discard the current conversation.
      }
    }
    window.addEventListener("focus", refreshModel);
    return () => {
      window.removeEventListener("focus", refreshModel);
      ctrl.abort();
      current.current?.abort();
    };
  }, [role, thread, revision]);
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items, pending]);
  async function send() {
    const prompt = text.trim();
    if (!info?.ready || !prompt || current.current) return;
    const ctrl = new AbortController();
    current.current = ctrl;
    wait(prompt);
    write("");
    warn("");
    try {
      const value = await sendMessage(role, thread, prompt, ctrl.signal);
      set((prev) => [...prev, value]);
      if (value.status !== "ok") write(prompt);
    } catch (e) {
      if (!ctrl.signal.aborted) {
        warn(apiError(e).message);
        write(prompt);
      }
    } finally {
      current.current = null;
      wait("");
    }
  }
  return (
    <div className="aiDesk">
      <div className="aiBanner">
        <Sparkles />
        <div>
          <h1>دستیار هوشمند مدار</h1>
          <small>
            {info?.ready
              ? info.model
              : info
                ? "مدل تنظیم نشده است"
                : "بررسی اتصال"}
          </small>
        </div>
      </div>
      <div className="aiFeed" role="log" ref={feed}>
        {!items.length && !pending && (
          <div className="aiIntro">
            <MessagesSquare />
            <h2>از کجا شروع کنیم؟</h2>
            <p>برای نوشتن، برنامه‌ریزی یا مقایسهٔ گزینه‌ها از من کمک بگیرید.</p>
            {info?.ready &&
              [
                "یک برنامهٔ کاری هفتگی پیشنهاد بده",
                "برای انتخاب لپ‌تاپ چه نکاتی مهم است؟",
              ].map((s) => (
                <button key={s} onClick={() => write(s)}>
                  {s}
                </button>
              ))}
          </div>
        )}
        {items.map((item) => (
          <Pair key={item.id} item={item} />
        ))}
        {pending && (
          <div className="aiPending">
            {pending}
            <p role="status">در انتظار پاسخ مدل…</p>
          </div>
        )}
      </div>
      {error && <div role="alert">{error}</div>}
      {((!info?.ready && info) || error) && (
        <div className="aiNotice">
          {info &&
            !info.ready &&
            "برای استفاده از مدل، مدیر سرور باید اتصال را تنظیم کند. راهنمای خرید محلی در دسترس است."}
          <button disabled={!!pending} onClick={() => reload(revision + 1)}>
            بررسی دوباره
          </button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <textarea
          aria-label="پیام به مدل"
          placeholder="پیام خود را بنویسید…"
          maxLength={4000}
          rows={2}
          disabled={!info?.ready || !!pending}
          value={text}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <button
          className="primary"
          aria-label="ارسال"
          disabled={!info?.ready || !text.trim() || !!pending}
        >
          <Send />
        </button>
      </form>
      <small>
        پیام و حداکثر چهار پرسش و پاسخ قبلی برای سرویس مدل ارسال می‌شود. گفتگو
        روی سرور ذخیره می‌شود و مدیران آن را می‌بینند. اطلاعات محرمانه نفرستید.
      </small>
    </div>
  );
}

export default function ModelChat({
  panel,
}: {
  panel: "admin" | "customer" | "pwa";
}) {
  const role = panel === "admin" ? "admin" : "customer";
  const docked = useContext(DockedChat);
  const [tab, select] = useState<"local" | "model" | "audit" | "history">(
    docked ? "local" : "model",
  );
  const [thread, open] = useState(() => crypto.randomUUID() as string);
  return (
    <section className="aiSpace">
      <div className="aiTabs">
        {(
          [
            ["model", "گفتگو با مدل", Sparkles],
            ["history", "تاریخچهٔ من", History],
            ["audit", "گفتگوهای کاربران", ShieldCheck],
            ["local", "راهنمای خرید", ShoppingBag],
          ] as const
        ).map(([key, label, Icon]) =>
          key === "audit" && (role !== "admin" || docked) ? null : (
            <button
              key={key}
              aria-pressed={tab === key}
              onClick={() => select(key)}
            >
              <Icon />
              {label}
            </button>
          ),
        )}
        {tab === "model" && (
          <button onClick={() => open(crypto.randomUUID())}>
            <Plus />
            گفتگوی جدید
          </button>
        )}
      </div>
      {tab === "local" ? (
        <LocalChat panel={panel} />
      ) : (
        <Session scope={role}>
          {(member) =>
            tab === "model" ? (
              <Conversation
                key={member.id + thread}
                role={role}
                thread={thread}
              />
            ) : (
              <Archive
                key={member.id + tab}
                role={role}
                audit={tab === "audit"}
                resume={(item) => {
                  open(item.thread);
                  select("model");
                }}
              />
            )
          }
        </Session>
      )}
    </section>
  );
}
