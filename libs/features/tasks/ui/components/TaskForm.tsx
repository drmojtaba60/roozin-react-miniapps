import { validTask } from "../../schemas/task";
import { useState } from "react";
import { Modal } from "../../../../shared";
import { priorities, categories } from "../../constants";
import { draft } from "../../mappers/draft";
import type { Task } from "../../types";
import { DuePicker } from "../../../../shared/DuePicker";
export function TaskForm({
  item,
  items,
  save,
  close,
}: {
  item: Task;
  items: Task[];
  save: (t: Task) => void;
  close: () => void;
}) {
  const [t, set] = useState(() => draft(item));
  const options = new Set([
    ...categories,
    ...items.map((i) => i.category).filter(Boolean),
  ]);
  return (
    <Modal
      title={items.some((i) => i.id === item.id) ? "ویرایش کار" : "کار جدید"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!validTask(t)) return;
          save({
            ...t,
            title: t.title.trim(),
            category: t.category.trim(),
            note: t.note.trim(),
          });
          close();
        }}
      >
        <label>
          عنوان کار
          <input
            required
            autoFocus
            value={t.title}
            onChange={(e) => set({ ...t, title: e.target.value })}
          />
        </label>
        <fieldset>
          <legend>اولویت</legend>
          <div className="flex gap-2 mt-1">
            {priorities.map((p, i) => (
              <button
                key={p}
                type="button"
                className={
                  "flex-1 bordered " + (t.priority === i ? "active" : "")
                }
                aria-pressed={t.priority === i}
                onClick={() => set({ ...t, priority: i })}
              >
                {p}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          دسته‌بندی
          <input
            list="categories"
            placeholder="انتخاب یا نوشتن دستهٔ جدید"
            value={t.category}
            onChange={(e) => set({ ...t, category: e.target.value })}
          />
        </label>
        <datalist id="categories">
          {[...options].map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <DuePicker value={t.due} onChange={(due) => set({ ...t, due })} />
        <label>
          توضیحات
          <textarea
            value={t.note}
            onChange={(e) => set({ ...t, note: e.target.value })}
          />
        </label>
        <button disabled={!validTask(t)} className="primary">
          ذخیره کار
        </button>
      </form>
    </Modal>
  );
}
