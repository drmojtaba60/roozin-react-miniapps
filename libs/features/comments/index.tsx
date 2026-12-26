import { z } from "zod";
import { MessagesSquare } from "lucide-react";
import { collection, canEdit } from "../../shared/storage";
import { CommentThread, type CommentItem } from "../../shared/ui/CommentThread";
import { NativeModalService } from "../../shared/ui/NativeModalService";
const schema = z.object({
  id: z.string().min(1),
  parent: z.string().nullable(),
  author: z.string().min(1),
  body: z.string().max(2000),
  created: z.int().min(0).max(8640000000000000),
  mine: z.boolean(),
  likes: z.int().nonnegative(),
  liked: z.boolean().optional(),
  edited: z.boolean().optional(),
  deleted: z.boolean().optional(),
  sample: z.boolean().optional(),
});
const useComments = collection<CommentItem>("roozin-comments", schema);
const examples: CommentItem[] = [
  {
    id: "a",
    parent: null,
    author: "سارا مرادی",
    body: "برای برنامه‌ریزی هفته، اول کارهای مهم را ثبت می‌کنید یا ساعت‌های آزاد را مشخص می‌کنید؟",
    likes: 12,
  },
  {
    id: "b",
    parent: "a",
    author: "امیر رضایی",
    body: "اول زمان جلسه‌ها را در تقویم مشخص می‌کنم. بعد برای هر روز فقط سه کار اصلی می‌گذارم.",
    likes: 6,
  },
  {
    id: "c",
    parent: "b",
    author: "نرگس امینی",
    body: "برای کارهایی که وسط روز پیش می‌آیند هم زمان خالی در نظر می‌گیرید؟",
    likes: 4,
  },
  {
    id: "d",
    parent: "c",
    author: "امیر رضایی",
    body: "بله، معمولاً نیم ساعت آخر روز را خالی می‌گذارم.",
    likes: 3,
  },
  {
    id: "e",
    parent: null,
    author: "نیما کریمی",
    body: "گزارش هفتگی هزینه‌ها کمکم کرد متوجه شوم چقدر برای رفت‌وآمد هزینه می‌کنم.",
    likes: 8,
  },
].map((c, i) => ({
  ...c,
  mine: false,
  sample: true,
  created: Date.UTC(2026, 8, 1, 8 + i),
}));
export default function Comments() {
  const { items, save, remove, storage } = useComments();
  const all = [
    ...examples.filter((c) => !items.some((i) => i.id === c.id)),
    ...items,
  ];
  async function erase(c: CommentItem) {
    if (!c.mine) return;
    const children = all.some((i) => i.parent === c.id);
    const result = await NativeModalService.open(
      "حذف نظر",
      children
        ? "متن این نظر حذف می‌شود و پاسخ‌ها باقی می‌مانند."
        : "این نظر حذف شود؟",
      undefined,
      { okText: "حذف" },
    );
    if (result.ok) {
      if (children)
        save({
          ...c,
          deleted: true,
          body: "",
          author: "حذف شده",
          liked: false,
          likes: 0,
        });
      else remove(c.id);
    }
  }
  return (
    <div className="mx-auto max-w-3xl" dir="rtl">
      <div className="discussionHero">
        <MessagesSquare />
        <div>
          <h1>گفتگو و نظرات</h1>
          <p>نظرها و پسندهای شما فقط در همین مرورگر ذخیره می‌شوند.</p>
        </div>
      </div>
      {!["ready", "saving", "loading"].includes(storage.phase) && (
        <div role="alert">
          {storage.phase === "unsaved"
            ? "تغییرات ذخیره نشده‌اند."
            : "خواندن دیدگاه‌ها ممکن نشد."}
          <button onClick={storage.retry}>تلاش دوباره</button>
        </div>
      )}
      {canEdit(storage.phase) ? (
        <CommentThread
          items={all}
          onPost={(body, parent) =>
            save({
              body,
              parent,
              id: crypto.randomUUID(),
              author: "کاربر محلی",
              mine: true,
              likes: 0,
              created: Date.now(),
            })
          }
          onEdit={(c, body) => {
            if (c.mine) save({ ...c, body, edited: true });
          }}
          onDelete={erase}
          onLike={(c) => save({ ...c, liked: !c.liked })}
        />
      ) : (
        storage.phase === "loading" && <p>در حال دریافت نظرها…</p>
      )}
    </div>
  );
}
