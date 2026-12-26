import { useState } from "react";
import { z } from "zod";
import { Plus, Pencil, Trash2, Columns3 } from "lucide-react";
import { DragDrop, type DragList } from "../../shared/ui/DragDrop";
import {
  ModalService,
  type ModalContentProps,
} from "../../shared/ui/ModalService";
import { Button, IconButton } from "../../shared/ui/actions";
import { Input, Textarea } from "../../shared/ui/fields";
import { collection, canEdit } from "../../shared/storage";
import { requiredText } from "../../shared/forms/rules";

const card = z.object({
  id: z.string().min(1),
  title: requiredText("عنوان کارت را وارد کنید.").max(100),
  note: z.string(),
  owner: z.string().trim().max(80).optional(),
});
type Card = z.infer<typeof card>;
const board = z
  .object({
    id: z.literal("karbon"),
    lists: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          items: z.array(card),
        }),
      )
      .length(3),
  })
  .refine(({ lists }) => {
    const ids = lists.flatMap((l) => l.items.map((c) => c.id));
    return (
      new Set(ids).size === ids.length &&
      lists.every((l, i) => l.id === ["todo", "doing", "done"][i])
    );
  });
const useBoard = collection("roozin-karbon", board);
const empty: DragList<Card>[] = [
  { id: "todo", title: "برای انجام", items: [] },
  { id: "doing", title: "در حال انجام", items: [] },
  { id: "done", title: "انجام‌شده", items: [] },
];

function Editor({ payload, ok, cancel }: ModalContentProps<Card>) {
  const [title, setTitle] = useState(payload.title);
  const [note, setNote] = useState(payload.note);
  const [owner, setOwner] = useState(payload.owner ?? "");
  const valid = card.safeParse({ ...payload, title, note, owner });
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid.success) ok(valid.data);
      }}
    >
      <Input
        label="عنوان کارت"
        autoFocus
        maxLength={100}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        label="نام و نام خانوادگی مسئول"
        placeholder="مثلاً نگار رضایی"
        maxLength={80}
        value={owner}
        onChange={(e) => setOwner(e.target.value)}
      />
      <Textarea
        label="توضیحات"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex gap-2">
        <Button disabled={!valid.success} type="submit">
          ذخیره
        </Button>
        <Button variant="outline" onClick={cancel}>
          لغو
        </Button>
      </div>
    </form>
  );
}

export default function Karbon() {
  const {
    items,
    save,
    storage: { phase, retry },
  } = useBoard();
  const lists = items[0]?.lists ?? empty;
  const total = lists.reduce((sum, list) => sum + list.items.length, 0);
  const done = lists[2].items.length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  function persist(next: DragList<Card>[]) {
    save({ id: "karbon", lists: next });
  }
  async function edit(listId: string, previous?: Card) {
    const result = await ModalService.open(
      previous ? "ویرایش کارت" : "کارت جدید",
      Editor,
      previous ?? { id: crypto.randomUUID(), title: "", note: "" },
    );
    if (!result.ok) return;
    persist(
      lists.map((l) =>
        l.id !== listId
          ? l
          : {
              ...l,
              items: previous
                ? l.items.map((c) => (c.id === previous.id ? result.data : c))
                : [...l.items, result.data],
            },
      ),
    );
  }
  async function remove(item: Card) {
    const result = await ModalService.open(
      "حذف کارت",
      `«${item.title}» حذف شود؟`,
      item.id,
      { okText: "حذف", size: "sm" },
    );
    if (result.ok)
      persist(
        lists.map((l) => ({
          ...l,
          items: l.items.filter((c) => c.id !== item.id),
        })),
      );
  }
  if (phase === "loading") return <p>در حال بازیابی کاربن…</p>;
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-5 items-center justify-between rounded-3xl bg-linear-to-l from-violet-800 to-indigo-600 text-white p-6 shadow-lg">
        <div>
          <h1 className="flex items-center gap-3">
            <Columns3 />
            کاربن
          </h1>
          <div className="mt-2 text-sm text-violet-100">
            برای جابه‌جایی، کارت را بکشید یا دستگیره را انتخاب کنید.
          </div>
        </div>
        <div className="w-56">
          <div className="flex justify-between mb-2 text-sm">
            <span>
              {done.toLocaleString("fa")} از {total.toLocaleString("fa")} کارت
              انجام شده
            </span>
            <strong>{percent.toLocaleString("fa")}٪</strong>
          </div>
          <div className="bg-white/25 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-300 h-full transition-all"
              style={{ width: percent + "%" }}
            />
          </div>
        </div>
      </div>
      {!canEdit(phase) || phase === "unsaved" ? (
        <div role="alert" className="flex items-center gap-3">
          {phase === "unsaved"
            ? "تغییرات ذخیره نشدند. پیش از خروج دوباره تلاش کنید."
            : "بازیابی اطلاعات کاربن ممکن نشد."}
          <Button onClick={retry}>تلاش دوباره</Button>
        </div>
      ) : null}
      {canEdit(phase) && (
        <>
          {!total && (
            <div className="flex flex-wrap gap-3 items-center">
              <Button onClick={() => edit("todo")} startIcon={<Plus />}>
                اولین کارت
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  persist(
                    empty.map((list, i) => ({
                      ...list,
                      items: [
                        ["طراحی صفحهٔ اصلی", "بازبینی رنگ‌ها و فاصله‌ها"],
                        ["توسعهٔ فرم ثبت‌نام", "بررسی ورودی‌های فارسی"],
                        ["تعریف مسیرهای پروژه", "مستندسازی ساختار"],
                      ][i].map((title, j) => ({
                        owner: [
                          "نگار رضایی",
                          "پارسا کریمی",
                          "سارا احمدی",
                          "علی شریفی",
                          "لیلا محمدی",
                          "آراد یوسفی",
                        ][i * 2 + j],
                        id: crypto.randomUUID(),
                        title,
                        note: "",
                      })),
                    })),
                  )
                }
              >
                افزودن کارت‌های نمونه
              </Button>
            </div>
          )}
          <DragDrop
            lists={lists}
            onChange={persist}
            renderHeader={(list) => (
              <IconButton
                label={`افزودن به ${list.title}`}
                icon={<Plus />}
                onClick={() => edit(list.id)}
              />
            )}
            renderItem={(item, list, floating) => {
              const owner = item.owner?.trim() || "بدون مسئول";
              const initials = owner
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("‌");
              const tone =
                list.id === "todo"
                  ? "info"
                  : list.id === "done"
                    ? "success"
                    : "brand";
              const colors = [
                "from-indigo-500 to-violet-700",
                "from-rose-500 to-pink-700",
                "from-teal-500 to-emerald-700",
                "from-orange-500 to-rose-700",
              ];
              return (
                <div data-tone={tone}>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-(--wash) px-3 py-1 text-xs font-bold text-(--fg)">
                    <span className="size-2 rounded-full bg-(--fg)" />
                    {list.title}
                  </span>
                  <strong className="block mt-3 text-base leading-7">
                    {item.title}
                  </strong>
                  {item.note && (
                    <p className="whitespace-pre-wrap mt-1 line-clamp-3 text-(--muted)">
                      {item.note}
                    </p>
                  )}
                  <div className="flex items-center flex-wrap gap-2 mt-4 pt-3 border-t border-(--line)">
                    <span
                      aria-hidden
                      className={`grid size-9 place-items-center rounded-full bg-linear-to-br text-white text-xs font-bold shadow-sm ${item.owner ? colors[owner.charCodeAt(0) % 4] : "from-slate-400 to-slate-600"}`}
                    >
                      {item.owner ? initials : "؟"}
                    </span>
                    <span className="flex-1 text-sm font-semibold">
                      {owner}
                    </span>
                    {!floating && (
                      <div className="flex gap-1">
                        <IconButton
                          label={`ویرایش ${item.title}`}
                          icon={<Pencil />}
                          onClick={() => edit(list.id, item)}
                        />
                        <IconButton
                          label={`حذف ${item.title}`}
                          icon={<Trash2 />}
                          onClick={() => remove(item)}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            }}
          />
        </>
      )}
    </div>
  );
}
