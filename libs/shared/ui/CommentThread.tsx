import { useState } from "react";
import {
  Heart,
  Reply,
  ChevronDown,
  ChevronLeft,
  Send,
  Trash2,
  Pencil,
} from "lucide-react";
import { threadRows, type CommentItem } from "./thread";
import "./comments.css";
export type { CommentItem };
export type CommentThreadProps = {
  question?: { accepted?: string; accept?: (id: string) => void };
  items: readonly CommentItem[];
  onPost: (body: string, parent: string | null) => void;
  onLike: (item: CommentItem) => void;
  onEdit: (item: CommentItem, body: string) => void;
  onDelete: (item: CommentItem) => void;
};
const num = (n: number) => n.toLocaleString("fa-IR");
const date = new Intl.DateTimeFormat("fa-IR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});
function Composer({
  answer = false,
  label,
  initial = "",
  cancel,
  submit,
}: {
  label: string;
  answer?: boolean;
  initial?: string;
  cancel?: () => void;
  submit: (body: string) => void;
}) {
  const [text, type] = useState(initial);
  return (
    <form
      className="discussionForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) {
          submit(text.trim());
          type("");
        }
      }}
    >
      <label>
        {label}
        <textarea
          autoFocus={!!cancel}
          value={text}
          maxLength={2000}
          rows={cancel ? 2 : 3}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") cancel?.();
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
              e.currentTarget.form?.requestSubmit();
          }}
          placeholder={
            answer ? "راه‌حل خود را توضیح دهید…" : "دیدگاهتان را بنویسید…"
          }
        />
      </label>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="ms-auto text-xs text-(--muted)" dir="ltr">
          {num(text.length)} / ۲٬۰۰۰
        </span>
        {cancel && (
          <button type="button" onClick={cancel}>
            انصراف
          </button>
        )}
        <button className="postComment" disabled={!text.trim()}>
          <Send />
          {initial
            ? "ذخیرهٔ تغییرات"
            : cancel || answer
              ? "ارسال پاسخ"
              : "ارسال نظر"}
        </button>
      </div>
    </form>
  );
}
export function CommentThread({
  question,
  items,
  onPost,
  onLike,
  onEdit,
  onDelete,
}: CommentThreadProps) {
  const [closed, collapse] = useState(new Set<string>());
  const [order, sort] = useState<"new" | "old" | "popular">("new");
  const [target, focus] = useState<{ id: string; edit: boolean }>();
  const byId = new Map(items.map((c) => [c.id, c]));
  const rows = threadRows(items, closed, order);
  function toggle(id: string) {
    const next = new Set(closed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    collapse(next);
  }
  return (
    <div className="discussion" dir="rtl">
      <Composer
        answer={!!question}
        label={question ? "پاسخ شما" : "نظر شما"}
        submit={(body) => onPost(body, null)}
      />
      <div className="flex items-center justify-between gap-2 flex-wrap my-5">
        <h2 aria-live="polite">
          {num(items.filter((c) => !c.deleted).length)}{" "}
          {question ? "پاسخ و گفتگو" : "دیدگاه"}
        </h2>
        <div className="discussionSort">
          {(["new", "old", "popular"] as const).map((k) => (
            <button key={k} aria-pressed={order === k} onClick={() => sort(k)}>
              {{ new: "جدیدترین", old: "قدیمی‌ترین", popular: "محبوب‌ترین" }[k]}
            </button>
          ))}
        </div>
      </div>
      {!items.length && (
        <p>
          {question
            ? "اولین پاسخ را شما بنویسید."
            : "اولین نفری باشید که نظر می‌دهد."}
        </p>
      )}
      {rows.map(({ item: c, depth, children }) => {
        const parent = c.parent ? byId.get(c.parent) : null;
        const active = target?.id === c.id;
        const likes = c.likes + Number(!!c.liked);
        return (
          <div
            key={c.id}
            className={depth ? "discussionRow nested" : "discussionRow"}
            style={{ "--level": Math.min(4, depth) } as React.CSSProperties}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <span
                aria-hidden
                className="discussionAvatar"
                style={{
                  background: c.deleted
                    ? "#717589"
                    : c.mine
                      ? "#6745cc"
                      : ["#087d78", "#b74f72", "#3768bd", "#986118"][
                          c.author.charCodeAt(0) % 4
                        ],
                }}
              >
                {c.deleted
                  ? "–"
                  : c.author
                      .split(" ")
                      .map((s) => s[0])
                      .slice(0, 2)
                      .join("‌")}
              </span>
              <strong>{c.deleted ? "نظر حذف شده" : c.author}</strong>
              {!c.deleted && (c.mine || c.sample) && (
                <span className="discussionBadge">
                  {c.mine ? "شما" : "نمونه"}
                </span>
              )}
              <time
                className="ms-auto text-xs text-(--muted)"
                dateTime={new Date(c.created).toISOString()}
              >
                {c.edited && !c.deleted ? "ویرایش شده · " : ""}
                {date.format(c.created)}
              </time>
            </div>
            {parent && (
              <div className="replyContext">
                <Reply />
                در پاسخ به {parent.deleted ? "نظر حذف‌شده" : parent.author} ·
                سطح {num(depth + 1)}
              </div>
            )}
            {!c.deleted && <p dir="auto">{c.body}</p>}
            {!c.deleted && question?.accepted === c.id && (
              <strong className="text-emerald-600">✓ پاسخ پذیرفته‌شده</strong>
            )}
            <div className="discussionActions">
              {!c.deleted && (
                <>
                  <button
                    aria-pressed={!!c.liked}
                    aria-label={"پسندیدن نظر " + c.author}
                    onClick={() => onLike(c)}
                  >
                    <Heart fill={c.liked ? "currentColor" : "none"} />
                    {num(likes)}
                  </button>
                  <button onClick={() => focus({ id: c.id, edit: false })}>
                    <Reply />
                    پاسخ
                  </button>
                  {!depth && question?.accept && (
                    <button onClick={() => question.accept?.(c.id)}>
                      {question.accepted === c.id ? "لغو پذیرش" : "پذیرش پاسخ"}
                    </button>
                  )}
                  {c.mine && (
                    <>
                      <button onClick={() => focus({ id: c.id, edit: true })}>
                        <Pencil />
                        ویرایش
                      </button>
                      <button onClick={() => onDelete(c)}>
                        <Trash2 />
                        حذف
                      </button>
                    </>
                  )}
                </>
              )}
              {!!children && (
                <button
                  className="ms-auto"
                  aria-expanded={!closed.has(c.id)}
                  onClick={() => toggle(c.id)}
                >
                  {closed.has(c.id) ? <ChevronLeft /> : <ChevronDown />}
                  {num(children)} پاسخ مستقیم
                </button>
              )}
            </div>
            {active && !c.deleted && (
              <Composer
                key={String(target.edit)}
                label={target.edit ? "ویرایش نظر" : "پاسخ به " + c.author}
                initial={target.edit ? c.body : ""}
                cancel={() => focus(undefined)}
                submit={(body) => {
                  if (target.edit) onEdit(c, body);
                  else {
                    onPost(body, c.id);
                    if (closed.has(c.id)) toggle(c.id);
                  }
                  focus(undefined);
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
