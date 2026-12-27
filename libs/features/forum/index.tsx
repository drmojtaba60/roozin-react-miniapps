import { useState } from "react";
import { z } from "zod";
import {
  CodeXml,
  Plus,
  Search,
  MessageSquare,
  Bookmark,
  CheckCircle2,
  Hash,
  ArrowRight,
} from "lucide-react";
import { collection, canEdit } from "../../shared/storage";
import { NativeModal } from "../../shared/ui/NativeModal";
import { CommentThread, type CommentItem } from "../../shared/ui/CommentThread";
import { examples, clean, count, erase } from "./model";
import "./forum.css";
const answer = z.object({
  id: z.string(),
  parent: z.string().nullable(),
  author: z.string(),
  mine: z.boolean(),
  body: z.string(),
  likes: z.int(),
  created: z.int().min(0).max(8640000000000000),
  liked: z.boolean().optional(),
  edited: z.boolean().optional(),
  sample: z.boolean().optional(),
  deleted: z.boolean().optional(),
});
const schema = z.object({
  id: z.string(),
  board: z.string(),
  title: z.string(),
  body: z.string(),
  code: z.string(),
  tags: z.array(z.string()),
  author: z.string(),
  mine: z.boolean(),
  answers: z.array(answer),
  accepted: z.string().optional(),
  marked: z.boolean().optional(),
  updated: z.number(),
});
type Topic = z.infer<typeof schema>;
const useTopics = collection<Topic>("roozin-forum", schema);
const useBoards = collection(
  "roozin-forum-boards",
  z.object({ id: z.string(), name: z.string() }),
);
const fa = (n: number) => n.toLocaleString("fa-IR");
const seed: Topic[] = examples.map(
  ([board, title, body, tags, author, text, code = ""], i) => ({
    id: "demo" + i,
    board,
    title,
    body,
    tags: tags.split(","),
    author,
    code,
    mine: false,
    updated: Date.UTC(2025, 9, 10 - i),
    accepted: i === 2 ? "sample" : undefined,
    answers: text
      ? [
          {
            id: "sample",
            parent: null,
            author: "نیما احمدی",
            mine: false,
            body: text,
            created: Date.UTC(2025, 9, 10 - i),
            sample: true,
            likes: 7 - i,
          },
        ]
      : [],
  }),
);
function Ask({
  boards,
  current,
  submit,
}: {
  boards: string[];
  current: string;
  submit: (q: Topic) => void;
}) {
  return (
    <form
      className="qaForm"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const read = (key: string) => String(data.get(key) ?? "").trim();
        if (!read("title") || !read("body")) return;
        submit({
          id: crypto.randomUUID(),
          board: read("board"),
          title: read("title"),
          body: read("body"),
          code: read("code"),
          tags: [
            ...new Set(
              read("tags")
                .split(/[,،]/)
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ].slice(0, 5),
          mine: true,
          author: "شما",
          answers: [],
          updated: Date.now(),
        });
      }}
    >
      <label>
        انجمن
        <select name="board" defaultValue={current || boards[0]}>
          {boards.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>
      <label>
        عنوان پرسش
        <input
          name="title"
          required
          pattern=".*\S.*"
          maxLength={140}
          placeholder="مشکل را در یک جمله بنویسید"
        />
      </label>
      <label>
        شرح مسئله
        <textarea
          name="body"
          required
          rows={4}
          maxLength={5000}
          onChange={(e) =>
            e.target.setCustomValidity(
              e.target.value.trim() ? "" : "شرح مسئله را وارد کنید",
            )
          }
        />
      </label>
      <label>
        قطعه کد اختیاری
        <textarea
          name="code"
          dir="ltr"
          rows={3}
          maxLength={5000}
          className="font-mono"
        />
      </label>
      <label>
        حداکثر ۵ برچسب با ویرگول
        <input name="tags" maxLength={120} placeholder="React, CSS" />
      </label>
      <button className="qaPrimary">ثبت پرسش</button>
    </form>
  );
}
export default function Forum() {
  const { items, save, storage } = useTopics();
  const groups = useBoards();
  const [board, choose] = useState(""),
    [id, open] = useState(""),
    [query, search] = useState(""),
    [filter, set] = useState("همه"),
    [modal, show] = useState(""),
    [name, type] = useState("");
  const boards = [
    ...groups.items.map((b) => b.name),
    ...examples.map((row) => row[0]),
  ];
  const all = [
    ...items,
    ...seed.filter((s) => !items.some((i) => i.id === s.id)),
  ].sort((a, b) => b.updated - a.updated);
  const topic = all.find((t) => t.id === id);
  const list = all.filter(
    (t) =>
      (!board || t.board === board) &&
      clean(
        [
          t.title,
          t.body,
          t.code,
          ...t.tags,
          ...t.answers.map((a) => a.body),
        ].join(" "),
      ).includes(clean(query)) &&
      (
        {
          همه: true,
          بی‌پاسخ: !count(t.answers),
          حل‌شده: !!t.accepted,
          ذخیره‌ها: !!t.marked,
          "پرسش‌های من": t.mine,
        } as Record<string, boolean>
      )[filter],
  );
  const unique = clean(name) && !boards.some((b) => clean(b) === clean(name));
  const issue = [storage, groups.storage].find(
    (s) => !canEdit(s.phase) || s.phase === "unsaved",
  );
  if (issue && !canEdit(issue.phase))
    return issue.phase === "loading" ? (
      <p>در حال دریافت گفتگوها…</p>
    ) : (
      <button onClick={issue.retry}>خطای بارگذاری · تلاش دوباره</button>
    );
  function reset(b = "") {
    choose(b);
    search("");
    set("همه");
    open("");
  }
  function change(patch: Partial<Topic>) {
    if (topic) save({ ...topic, ...patch, updated: Date.now() });
  }
  function edit(a: CommentItem) {
    if (topic)
      change({ answers: topic.answers.map((x) => (x.id === a.id ? a : x)) });
  }
  function tags(t: Topic) {
    return (
      <div className="qaTags">
        {t.tags.map((s) => (
          <button
            key={s}
            onClick={() => {
              reset();
              search(s);
            }}
          >
            <bdi>{s}</bdi>
          </button>
        ))}
      </div>
    );
  }
  function mark(t: Topic) {
    return (
      <button
        aria-label={"ذخیره " + t.title}
        aria-pressed={!!t.marked}
        onClick={() => save({ ...t, marked: !t.marked })}
      >
        <Bookmark size={19} fill={t.marked ? "currentColor" : "none"} />
      </button>
    );
  }
  return (
    <div className="qa" dir="rtl">
      <header>
        <div>
          <h1>
            <CodeXml />
            انجمن برنامه‌نویسی
          </h1>
          <p>
            {fa(boards.length)} انجمن · {fa(all.length)} پرسش ·{" "}
            {fa(all.reduce((n, t) => n + count(t.answers), 0))} پاسخ
          </p>
        </div>
        <button className="qaPrimary" onClick={() => show("ask")}>
          <Plus size={19} />
          پرسش جدید
        </button>
      </header>
      <small>
        نسخهٔ محلی · گفتگوهای نمونه و نوشته‌های شما فقط در این مرورگر در
        دسترس‌اند.
      </small>
      {issue && (
        <button role="alert" onClick={issue.retry}>
          ذخیره نشد · تلاش دوباره
        </button>
      )}
      <div className="qaLayout">
        <aside>
          <button aria-pressed={!board} onClick={() => reset()}>
            همهٔ انجمن‌ها
          </button>
          {boards.map((b) => (
            <button key={b} aria-pressed={board === b} onClick={() => reset(b)}>
              <Hash size={16} />
              {b}
              <small>{fa(all.filter((t) => t.board === b).length)}</small>
            </button>
          ))}
          <button onClick={() => show("board")}>
            <Plus size={16} />
            ساخت انجمن
          </button>
        </aside>
        <div className="min-w-0">
          {topic ? (
            <>
              <button className="qaBack" onClick={() => open("")}>
                <ArrowRight size={17} />
                بازگشت به پرسش‌ها
              </button>
              <article className="qaDetail">
                <div className="qaMeta">
                  {topic.board} · {topic.author}
                  {mark(topic)}
                </div>
                <h2>{topic.title}</h2>
                <p dir="auto">{topic.body}</p>
                {topic.code && (
                  <pre dir="ltr">
                    <code>{topic.code}</code>
                  </pre>
                )}
                {tags(topic)}
              </article>
              <CommentThread
                key={topic.id}
                items={topic.answers}
                question={{
                  accepted: topic.accepted,
                  accept: topic.mine
                    ? (key) =>
                        change({
                          accepted: topic.accepted === key ? undefined : key,
                        })
                    : undefined,
                }}
                onPost={(body, parent) =>
                  change({
                    answers: [
                      ...topic.answers,
                      {
                        id: crypto.randomUUID(),
                        author: "شما",
                        mine: true,
                        likes: 0,
                        created: Date.now(),
                        parent,
                        body,
                      },
                    ],
                  })
                }
                onLike={(a) => edit({ ...a, liked: !a.liked })}
                onEdit={(a, body) => edit({ ...a, body, edited: true })}
                onDelete={(a) => show("delete:" + a.id)}
              />
            </>
          ) : (
            <>
              <label className="qaSearch">
                <Search size={20} />
                <input
                  aria-label="جستجوی انجمن"
                  type="search"
                  placeholder="جستجو در پرسش‌ها، پاسخ‌ها و برچسب‌ها…"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="qaTabs">
                {["همه", "بی‌پاسخ", "حل‌شده", "ذخیره‌ها", "پرسش‌های من"].map(
                  (f) => (
                    <button
                      key={f}
                      aria-pressed={filter === f}
                      onClick={() => set(f)}
                    >
                      {f}
                    </button>
                  ),
                )}
              </div>
              {list.map((t) => (
                <article key={t.id}>
                  <div className="qaMeta">
                    <span>{t.board}</span>
                    {t.author}
                    {t.accepted && (
                      <b>
                        <CheckCircle2 size={16} />
                        حل‌شده
                      </b>
                    )}
                    {mark(t)}
                  </div>
                  <button className="qaTitle" onClick={() => open(t.id)}>
                    {t.title}
                  </button>
                  <p className="line-clamp-2">{t.body}</p>
                  <footer>
                    {tags(t)}
                    <button onClick={() => open(t.id)}>
                      <MessageSquare size={16} />
                      {fa(count(t.answers))} پاسخ
                    </button>
                  </footer>
                </article>
              ))}
              {!list.length && (
                <article>
                  پرسشی پیدا نشد.{" "}
                  <button onClick={() => reset()}>نمایش همه</button>
                </article>
              )}
            </>
          )}
        </div>
      </div>
      {modal && (
        <NativeModal
          title={
            modal === "ask"
              ? "پرسش جدید"
              : modal === "board"
                ? "ساخت انجمن"
                : "حذف پاسخ؟"
          }
          close={() => show("")}
        >
          {modal === "ask" ? (
            <Ask
              boards={boards}
              current={board}
              submit={(q) => {
                save(q);
                reset(q.board);
                open(q.id);
                show("");
              }}
            />
          ) : modal === "board" ? (
            <form
              className="qaForm"
              onSubmit={(e) => {
                e.preventDefault();
                if (!unique) return;
                groups.save({ id: crypto.randomUUID(), name: name.trim() });
                reset(name.trim());
                type("");
                show("");
              }}
            >
              <label>
                نام انجمن
                <input
                  required
                  maxLength={38}
                  value={name}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              {name && !unique && <p>نام معتبر و غیرتکراری وارد کنید.</p>}
              <button className="qaPrimary" disabled={!unique}>
                ایجاد انجمن
              </button>
            </form>
          ) : (
            topic && (
              <div className="qaForm">
                <p>متن پاسخ حذف می‌شود و گفتگوهای زیر آن باقی می‌مانند.</p>
                <button
                  className="qaPrimary"
                  onClick={() => {
                    const key = modal.slice(7);
                    change({
                      answers: erase(topic.answers, key),
                      accepted:
                        topic.accepted === key ? undefined : topic.accepted,
                    });
                    show("");
                  }}
                >
                  تأیید حذف پاسخ
                </button>
              </div>
            )
          )}
        </NativeModal>
      )}
    </div>
  );
}
