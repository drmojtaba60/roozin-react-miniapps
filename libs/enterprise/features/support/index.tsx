import { useCallback, useEffect, useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  MessagesSquare,
  Search,
  Plus,
  ChevronDown,
  Send,
  LifeBuoy,
  RefreshCw,
} from "lucide-react";
import { Session } from "../../ui/Session";
import { useGrabRail } from "../../ui/useGrabRail";
import { apiError, signalChange, useRefresh } from "../../data/profiles";
import {
  read,
  save,
  matches,
  send,
  answer,
  remove,
  inbox,
  type Page,
  type Faq,
  type Message,
} from "../../data/support";
import "./support.css";
const fa = (n: number) => n.toLocaleString("fa");
export default function Support({ admin }: { admin: boolean }) {
  return admin ? (
    <Session scope="admin">{(m) => <Center key={m.id} admin />}</Session>
  ) : (
    <Center admin={false} />
  );
}
function Center({ admin }: { admin: boolean }) {
  const [page, set] = useState<Page>(),
    [error, warn] = useState(""),
    [version, rev] = useState(0),
    [messages, toggle] = useState(false);
  const reload = useCallback(() => rev((i) => i + 1), []);
  useRefresh(
    useCallback(() => {
      if (!admin) reload();
    }, [admin, reload]),
  );
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      try {
        const result = await read(admin, ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(result);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [admin, version]);
  return (
    <div className="supportHub">
      <div className="supportHero">
        <div>
          <small>
            <LifeBuoy /> مرکز پشتیبانی مدار
          </small>
          <h1>{admin ? "مدیریت پشتیبانی" : "چطور می‌توانیم کمک کنیم؟"}</h1>
          <p>
            {admin
              ? "اطلاعات تماس، پاسخ‌های عمومی و پیام‌های خصوصی کاربران"
              : "پاسخ سؤال‌ها را پیدا کنید یا مستقیم برای تیم ما پیام بفرستید."}
          </p>
        </div>
        <MessagesSquare />
      </div>
      <div className="supportTabs">
        <button aria-pressed={!messages} onClick={() => toggle(false)}>
          {admin ? "تماس و مدیریت FAQ" : "تماس با ما و سؤالات متداول"}
        </button>
        <button aria-pressed={messages} onClick={() => toggle(true)}>
          {admin ? "صندوق پیام‌ها" : "ارسال و پیگیری پیام"}
        </button>
      </div>
      <div hidden={messages}>
        {error && (
          <p role="alert">
            {error} <button onClick={reload}>تلاش مجدد</button>
          </p>
        )}
        {page ? (
          admin ? (
            <Editor key={page.version} page={page} reload={reload} />
          ) : (
            <PublicPage page={page} contact={() => toggle(true)} />
          )
        ) : (
          !error && "در حال دریافت…"
        )}
      </div>
      {messages &&
        (admin ? (
          <Inbox admin />
        ) : (
          <Session scope="customer">
            {(m) => <Inbox key={m.id} admin={false} />}
          </Session>
        ))}
    </div>
  );
}
function PublicPage({ page, contact }: { page: Page; contact: () => void }) {
  const [query, search] = useState(""),
    [category, choose] = useState("");
  const categories = [...new Set(page.items.map((v) => v.category))];
  const active = categories.includes(category) ? category : "";
  const rows = matches(page.items, query, active);
  const grab = useGrabRail();
  return (
    <div className="supportSplit">
      <section className="supportCard">
        <h2>سؤالات متداول</h2>
        <label className="supportSearch">
          <Search />
          <input
            type="search"
            aria-label="جست‌وجوی سؤال"
            placeholder="دنبال چه چیزی هستید؟"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="supportFilters" {...grab}>
          {["", ...categories].map((c) => (
            <button
              key={c}
              aria-pressed={active === c}
              onClick={() => choose(c)}
            >
              {c || "همه"}
            </button>
          ))}
        </div>
        {rows.map((row, i) => (
          <details key={row.question + i}>
            <summary>
              <ChevronDown />
              {row.question}
            </summary>
            <p>{row.answer}</p>
          </details>
        ))}
        {!rows.length && <p>پاسخی پیدا نشد. برایمان پیام بفرستید.</p>}
      </section>
      <section className="supportCard supportContact">
        <h2>تماس با ما</h2>
        {page.phone && (
          <a
            href={
              "tel:" +
              page.phone
                .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
                .replace(/[^+0-9]/g, "")
            }
          >
            <Phone />
            <bdi dir="ltr">{page.phone}</bdi>
          </a>
        )}
        {page.email && (
          <a href={"mailto:" + page.email}>
            <Mail />
            <bdi>{page.email}</bdi>
          </a>
        )}
        {page.hours && (
          <p>
            <Clock />
            {page.hours}
          </p>
        )}
        {page.address && (
          <p>
            <MapPin />
            {page.address}
          </p>
        )}
        <button className="primary" onClick={contact}>
          <Send />
          ارسال پیام خصوصی
        </button>
        <small>پاسخ را با همین حساب در «پیام‌های من» ببینید.</small>
      </section>
    </div>
  );
}
function Editor({ page, reload }: { page: Page; reload: () => void }) {
  const [draft, set] = useState(page),
    [index, select] = useState(0),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [note, notify] = useState("");
  const { items } = draft,
    current = items[index];
  function patch(values: Partial<Page>) {
    set({ ...draft, ...values });
    notify("");
  }
  function edit(values: Partial<Faq>) {
    patch({
      items: items.map((v, i) => (i === index ? { ...v, ...values } : v)),
    });
  }
  function move(to: number) {
    const next = items.slice();
    next.splice(to, 0, ...next.splice(index, 1));
    patch({ items: next });
    select(to);
  }
  async function publish() {
    const bad = items.findIndex(
      (v) => !v.answer.trim() || !v.question.trim() || !v.category.trim(),
    );
    if (bad >= 0) {
      select(bad);
      warn("دسته، سؤال و پاسخ را کامل کنید.");
      return;
    }
    lock(true);
    warn("");
    notify("");
    try {
      await save(draft);
      set({ ...draft, version: draft.version + 1 });
      notify("اطلاعات تماس و سؤالات ذخیره شدند.");
      signalChange();
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={busy} className="supportEditor">
      <div className="supportSplit">
        <section className="supportCard">
          <div className="supportLine">
            <h2>سؤالات متداول</h2>
            <button
              disabled={items.length >= 80}
              onClick={() => {
                patch({
                  items: [
                    ...items,
                    {
                      category: "عمومی",
                      question: "",
                      answer: "",
                      visible: true,
                    },
                  ],
                });
                select(items.length);
              }}
            >
              <Plus />
              سؤال جدید
            </button>
          </div>
          {current ? (
            <>
              <select
                aria-label="انتخاب سؤال"
                value={index}
                onChange={(e) => select(+e.target.value)}
              >
                {items.map((v, i) => (
                  <option key={i} value={i}>
                    {fa(i + 1)} · {v.question || "جدید"}
                    {!v.visible && " (پنهان)"}
                  </option>
                ))}
              </select>
              <label>
                دسته‌بندی
                <input
                  maxLength={40}
                  value={current.category}
                  onChange={(e) => edit({ category: e.target.value })}
                />
              </label>
              <label>
                سؤال
                <input
                  maxLength={180}
                  value={current.question}
                  onChange={(e) => edit({ question: e.target.value })}
                />
              </label>
              <label>
                پاسخ
                <textarea
                  rows={5}
                  maxLength={1500}
                  value={current.answer}
                  onChange={(e) => edit({ answer: e.target.value })}
                />
              </label>
              <div className="supportLine">
                <label>
                  <input
                    type="checkbox"
                    checked={current.visible}
                    onChange={(e) => edit({ visible: e.target.checked })}
                  />{" "}
                  نمایش عمومی
                </label>
                <button disabled={!index} onClick={() => move(index - 1)}>
                  بالاتر
                </button>
                <button
                  disabled={index === items.length - 1}
                  onClick={() => move(index + 1)}
                >
                  پایین‌تر
                </button>
                <button
                  onClick={() => {
                    if (confirm("این سؤال حذف شود؟")) {
                      patch({ items: items.filter((_, i) => i !== index) });
                      select(Math.max(0, index - 1));
                    }
                  }}
                >
                  حذف
                </button>
              </div>
            </>
          ) : (
            <p>اولین سؤال را اضافه کنید.</p>
          )}
        </section>
        <section className="supportCard">
          <h2>راه‌های ارتباطی</h2>
          {(
            [
              ["phone", "تلفن", 32],
              ["email", "ایمیل", 150],
              ["hours", "ساعت پاسخ‌گویی", 120],
              ["address", "نشانی", 240],
            ] as const
          ).map(([field, label, max]) => (
            <label key={field}>
              {label}
              <input
                maxLength={max}
                dir={field === "email" || field === "phone" ? "ltr" : "rtl"}
                value={draft[field]}
                onChange={(e) => patch({ [field]: e.target.value })}
              />
            </label>
          ))}
          <small>فیلدهای خالی نمایش داده نمی‌شوند.</small>
        </section>
      </div>
      {error && <p role="alert">{error}</p>}
      {note && <p role="status">{note}</p>}
      <div className="supportLine">
        <button className="primary" onClick={publish}>
          ذخیره و انتشار
        </button>
        <button
          onClick={() => {
            if (confirm("تغییرات ذخیره‌نشده کنار گذاشته شود؟")) {
              set(page);
              select(0);
              reload();
              warn("");
              notify("");
            }
          }}
        >
          بازخوانی
        </button>
      </div>
    </fieldset>
  );
}
function Inbox({ admin }: { admin: boolean }) {
  const [messages, set] = useState<Message[]>([]),
    [revision, rev] = useState(0),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [note, notify] = useState(""),
    [pending, filter] = useState(false),
    [loading, wait] = useState(true);
  const reload = useCallback(() => rev((i) => i + 1), []);
  useRefresh(reload);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      wait(true);
      try {
        const data = await inbox(admin, ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(data);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      } finally {
        if (!ctrl.signal.aborted) wait(false);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [revision, admin]);
  async function act(job: () => Promise<string>) {
    lock(true);
    warn("");
    notify("");
    try {
      notify(await job());
      reload();
      signalChange();
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      lock(false);
    }
  }
  const rows = messages.filter((m) => !pending || !m.reply);
  return (
    <fieldset className="supportEditor" disabled={busy}>
      {!admin && (
        <form
          className="supportCard"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              d = new FormData(form);
            void act(async () => {
              const id = await send(
                String(d.get("subject")),
                String(d.get("body")),
              );
              form.reset();
              return "پیام ثبت شد. شمارهٔ پیگیری " + fa(id);
            });
          }}
        >
          <h2>پیام جدید</h2>
          <label>
            موضوع
            <input name="subject" required maxLength={120} />
          </label>
          <label>
            پیام
            <textarea rows={4} required name="body" maxLength={2000} />
          </label>
          <button className="primary">
            <Send />
            ارسال پیام
          </button>
        </form>
      )}
      {note && <p role="status">{note}</p>}
      {error && <p role="alert">{error}</p>}
      <section className="supportCard">
        <div className="supportLine">
          <h2>{admin ? "پیام‌های کاربران" : "پیام‌های من"}</h2>
          <label>
            <input
              type="checkbox"
              checked={pending}
              onChange={(e) => filter(e.target.checked)}
            />{" "}
            فقط بی‌پاسخ
          </label>
          <button aria-label="تازه‌سازی پیام‌ها" onClick={reload}>
            <RefreshCw />
          </button>
        </div>
        {!rows.length && (
          <p>{loading ? "در حال دریافت…" : "پیامی در این بخش نیست."}</p>
        )}
        {rows.map((m) => (
          <details key={m.id}>
            <summary>
              <ChevronDown />#{fa(m.id)} · {m.subject}
              <small>{m.reply ? "پاسخ داده شد" : "در انتظار پاسخ"}</small>
            </summary>
            <small>
              {m.author} · {new Date(m.created).toLocaleString("fa-IR")}
            </small>
            <p>{m.body}</p>
            {admin ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const reply = String(
                    new FormData(e.currentTarget).get("reply"),
                  );
                  void act(async () => {
                    await answer(m, reply);
                    return "پاسخ در پنل کاربر ثبت شد.";
                  });
                }}
              >
                <textarea
                  key={m.version}
                  name="reply"
                  aria-label="پاسخ مدیر"
                  rows={3}
                  required
                  maxLength={2000}
                  defaultValue={m.reply ?? ""}
                />
                <div className="supportLine">
                  <button className="primary">
                    {m.reply ? "ویرایش پاسخ" : "ثبت پاسخ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("پیام و پاسخ برای هر دو طرف حذف شوند؟"))
                        void act(async () => {
                          await remove(m);
                          return "پیام حذف شد.";
                        });
                    }}
                  >
                    حذف
                  </button>
                </div>
              </form>
            ) : (
              m.reply && (
                <blockquote>
                  پاسخ پشتیبانی<p>{m.reply}</p>
                </blockquote>
              )
            )}
          </details>
        ))}
      </section>
    </fieldset>
  );
}
