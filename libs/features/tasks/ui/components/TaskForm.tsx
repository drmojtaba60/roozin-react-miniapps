import { ZodForm } from "../../../../shared/forms/ZodForm";
import { Input, Autocomplete, Textarea } from "../../../../shared/ui/fields";
import { Button } from "../../../../shared/ui/actions";
import { taskSchema } from "../../schemas/task";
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
      <ZodForm
        schema={taskSchema}
        draft={t}
        fields={["title"]}
        onValid={(data) => {
          save(data);
          close();
        }}
      >
        {(errors) => (
          <>
            <Input
              label="عنوان کار"
              name="title"
              error={errors.title}
              required
              autoFocus
              value={t.title}
              onChange={(e) => set({ ...t, title: e.target.value })}
            />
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
            <Autocomplete
              label="دسته‌بندی"
              options={[...options].filter((s): s is string => !!s)}
              placeholder="انتخاب یا نوشتن دستهٔ جدید"
              value={t.category}
              onChange={(e) => set({ ...t, category: e.target.value })}
            />
            <DuePicker value={t.due} onChange={(due) => set({ ...t, due })} />
            <Textarea
              label="توضیحات"
              value={t.note}
              onChange={(e) => set({ ...t, note: e.target.value })}
            />
            <Button type="submit">ذخیره کار</Button>
          </>
        )}
      </ZodForm>
    </Modal>
  );
}
