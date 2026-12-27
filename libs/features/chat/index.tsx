import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import {
  Bot,
  Plus,
  Trash2,
  Send,
  Square,
  Copy,
  Clock,
  Stethoscope,
  FileText,
  ShoppingBag,
  ArrowLeft,
  History,
} from "lucide-react";
import { NativeModal } from "../../shared/ui/NativeModal";
import { collection, canEdit } from "../../shared/storage";
import { routes, hrefFor, routeNames } from "../../shared/routes";
import { reply } from "./model";
import "./chat.css";
const line = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string(),
  route: z.enum(routeNames).optional(),
  at: z.number(),
});
const schema = z.object({ id: z.string(), messages: z.array(line).min(1) });
const useChats = collection<z.infer<typeof schema>>("roozin-chat", schema);
const endpoint = import.meta.env.VITE_CHAT_ENDPOINT as string | undefined;
const suggestions = [
  [Clock, "برنامهٔ تمرکز", "برنامه تمرکز ۹۰ دقیقه"],
  [Stethoscope, "راهنمای نوبت", "چطور نوبت دکتر بگیرم؟"],
  [FileText, "خلاصهٔ متن", "خلاصه: "],
  [ShoppingBag, "راهنمای فروشگاه", "چطور کالاها را مقایسه کنم؟"],
] as const;
const stamp = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit",
});
export default function Chat() {
  const { items, save, remove, storage } = useChats();
  const [id, select] = useState(""),
    [draft, write] = useState(""),
    [busy, wait] = useState(false),
    [online, mode] = useState(false),
    [error, report] = useState(""),
    [history, toggle] = useState(false),
    [deleting, ask] = useState(false),
    [copied, mark] = useState(-1);
  const active = items.find((c) => c.id === id);
  const messages = active?.messages ?? [];
  const box = useRef<HTMLTextAreaElement>(null),
    log = useRef<HTMLDivElement>(null),
    request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [id, messages.length, busy]);
  function switchChat(next = "") {
    select(next);
    write("");
    report("");
    mark(-1);
    toggle(false);
    mode(false);
  }
  async function send(value: string) {
    const text = value.trim();
    if (!text || request.current || !canEdit(storage.phase)) return;
    const controller = new AbortController();
    request.current = controller;
    wait(true);
    report("");
    write(text);
    const key = id || crypto.randomUUID();
    const input = [
      ...messages,
      { role: "user" as const, text, at: Date.now() },
    ];
    const timer = setTimeout(() => controller.abort("timeout"), 30000);
    try {
      let answer: ReturnType<typeof reply>;
      if (online && endpoint) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: input
              .slice(-12)
              .map(({ role, text }) => ({ role, content: text })),
          }),
          signal: controller.signal,
          credentials: "omit",
          redirect: "error",
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        answer = {
          text: z
            .string()
            .trim()
            .min(1)
            .max(20000)
            .parse(data.reply ?? data.choices?.[0]?.message?.content),
        };
      } else {
        answer = reply(text, messages.at(-1)?.route);
      }
      if (controller.signal.aborted) return;
      save({
        id: key,
        messages: [...input, { role: "assistant", ...answer, at: Date.now() }],
      });
      select(key);
      write("");
    } catch {
      write(text);
      report(
        controller.signal.reason === "stop"
          ? "ارسال متوقف شد."
          : "پاسخ دریافت نشد. دوباره تلاش کن یا حالت محلی را انتخاب کن.",
      );
    } finally {
      clearTimeout(timer);
      request.current = null;
      wait(false);
      box.current?.focus();
    }
  }
  if (!canEdit(storage.phase))
    return storage.phase === "loading" ? (
      <p>در حال باز کردن گفتگوها…</p>
    ) : (
      <button onClick={storage.retry}>خطای خواندن تاریخچه · تلاش دوباره</button>
    );
  return (
    <section className="rzChat" dir="rtl">
      <header>
        <div className="rcMark">
          <Bot />
        </div>
        <div>
          <h1>دستیار روزین</h1>
          <small>
            {online ? "مدل متصل" : "راهنمای محلی · بدون ارسال داده"}
          </small>
        </div>
        <button
          className="rcHistory"
          disabled={busy}
          onClick={() => toggle(!history)}
          aria-expanded={history}
          aria-label="تاریخچه"
        >
          <History size={19} />
        </button>
        <button
          disabled={busy}
          onClick={() => switchChat()}
          aria-label="گفتگوی جدید"
        >
          <Plus size={19} />
        </button>
        {active && (
          <button
            disabled={busy}
            onClick={() => ask(true)}
            aria-label="حذف گفتگو"
          >
            <Trash2 size={18} />
          </button>
        )}
      </header>
      {history && (
        <aside>
          {!items.length
            ? "هنوز گفتگویی ثبت نشده است."
            : items.map((c) => (
                <button
                  key={c.id}
                  aria-pressed={id === c.id}
                  onClick={() => switchChat(c.id)}
                >
                  {c.messages[0].text.slice(0, 40)}
                </button>
              ))}
        </aside>
      )}
      <div className="rcLog" role="log" aria-label="پیام‌ها" ref={log}>
        {!messages.length && !busy && (
          <div className="rcWelcome">
            <div className="rcMark">
              <Bot size={42} />
            </div>
            <h2>سلام، از کجا شروع کنیم؟</h2>
            <p>
              {online
                ? "پیامت را برای مدل بنویس."
                : "یکی از نمونه‌ها را انتخاب کن یا دربارهٔ امکانات روزین بپرس."}
            </p>
            {!online && (
              <div>
                {suggestions.map(([Icon, title, q]) => (
                  <button
                    key={title}
                    onClick={() => {
                      if (q.endsWith(" ")) {
                        write(q);
                        box.current?.focus();
                      } else void send(q);
                    }}
                  >
                    <Icon />
                    <strong>{title}</strong>
                    <small>{q.endsWith(" ") ? "متن را وارد کن" : q}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <article key={i} data-role={m.role}>
            <div dir="auto">{m.text}</div>
            {m.route && (
              <a href={hrefFor(m.route)}>
                رفتن به {routes[m.route]} <ArrowLeft size={16} />
              </a>
            )}
            <footer>
              {stamp.format(m.at)}
              {m.role === "assistant" && (
                <button
                  aria-label="کپی پاسخ"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(m.text);
                      mark(i);
                    } catch {
                      report("کپی خودکار ممکن نشد. متن را انتخاب کن.");
                    }
                  }}
                >
                  {copied === i ? "کپی شد" : <Copy size={15} />}
                </button>
              )}
            </footer>
          </article>
        ))}
        {busy && <article data-role="user">{draft}</article>}
        {busy && <p role="status">در انتظار پاسخ…</p>}
      </div>
      {error && <p role="alert">{error}</p>}
      {storage.phase === "unsaved" && (
        <button onClick={storage.retry}>تاریخچه ذخیره نشد · تلاش دوباره</button>
      )}
      {endpoint && (
        <label>
          <input
            disabled={busy}
            type="checkbox"
            checked={online}
            onChange={(e) => mode(e.target.checked)}
          />{" "}
          ارسال حداکثر ۱۲ پیام اخیر به مدل در <bdi>{endpoint}</bdi>
        </label>
      )}
      <div className="rcCompose">
        <textarea
          aria-label="پیام"
          placeholder="پیامت را بنویس…"
          value={draft}
          maxLength={4000}
          rows={2}
          readOnly={busy}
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
            aria-label="توقف"
            onClick={() => request.current?.abort("stop")}
          >
            <Square />
          </button>
        ) : (
          <button
            aria-label="ارسال"
            disabled={!draft.trim()}
            onClick={() => void send(draft)}
          >
            <Send size={20} />
          </button>
        )}
      </div>
      <small>
        تاریخچه در همین مرورگر ذخیره می‌شود. برای خط جدید Shift + Enter بزن.
      </small>
      {deleting && (
        <NativeModal title="حذف این گفتگو؟" close={() => ask(false)}>
          <p>همهٔ پیام‌های این گفتگو از مرورگر حذف می‌شوند.</p>
          <div className="flex justify-between mt-5">
            <button onClick={() => ask(false)}>انصراف</button>
            <button
              className="text-rose-500"
              onClick={() => {
                remove(id);
                switchChat();
                ask(false);
              }}
            >
              تأیید حذف
            </button>
          </div>
        </NativeModal>
      )}
    </section>
  );
}
