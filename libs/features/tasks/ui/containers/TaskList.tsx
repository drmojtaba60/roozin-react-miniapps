import { IconButton } from "../../../../shared/ui/actions";
import { ConfirmDialog } from "../../../../shared/ui/overlays";
import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { num } from "../../../../shared";
import { localDay, dueLabel, ms } from "../../../../shared/dates";
import { priorities } from "../../constants";
import { useTasks } from "../../stores";
import type { Task } from "../../types";
import { TaskForm } from "../components/TaskForm";
type Props = { items: Task[]; date?: number };
export function DayTasks(props: Props) {
  return <TaskList {...props} />;
}
export function TaskList({ items, date }: Props) {
  const store = useTasks();
  const [edit, open] = useState<Task>();
  const compact = date !== undefined;
  // تقویم و فهرست کارها از یک مخزن استفاده می‌کنند تا تغییر سررسید به کپی جداگانه نیاز نداشته باشد.
  return (
    <>
      <header>
        <strong>کارها ({num(items.length)})</strong>
        <button
          aria-label="کار جدید"
          className={compact ? "" : "primary"}
          onClick={() =>
            open({ id: crypto.randomUUID(), done: false, title: "", due: date })
          }
        >
          <Plus />
          {!compact && "کار جدید"}
        </button>
      </header>
      {items.map((t) => (
        <div className="task" key={t.id}>
          <input
            aria-label={"انجام " + t.title}
            type="checkbox"
            checked={t.done}
            onChange={() => store.save({ ...t, done: !t.done })}
          />
          <div className="min-w-0 flex-1">
            <button
              className={
                "text-right p-0 " + (t.done ? "line-through opacity-50" : "")
              }
              onClick={() => open(t)}
            >
              {t.title}
            </button>
            {t.note && <p className="whitespace-pre-wrap">{t.note}</p>}
            <div className="tags">
              <span data-level={t.priority ?? 1}>
                {priorities[t.priority ?? 1]}
              </span>
              {t.category && <span>{t.category}</span>}
              {!compact && t.due !== undefined && (
                <span>
                  {!t.done && t.due < localDay() ? "عقب‌افتاده · " : ""}
                  {dueLabel.format(t.due * ms)}
                </span>
              )}
            </div>
          </div>
          {!compact && (
            <button aria-label="ویرایش" onClick={() => open(t)}>
              <Pencil />
            </button>
          )}
          <ConfirmDialog
            title="حذف کار"
            description={"«" + t.title + "» حذف شود؟"}
            trigger={
              <IconButton
                label="حذف"
                icon={<Trash2 />}
                tone="danger"
                size="sm"
              />
            }
            onConfirm={() => store.remove(t.id)}
          />
        </div>
      ))}
      {edit && (
        <TaskForm
          item={edit}
          items={store.items}
          save={store.save}
          close={() => open(undefined)}
        />
      )}
    </>
  );
}
