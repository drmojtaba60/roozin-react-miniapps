import { Select } from "../../../../shared/ui/fields";
import { Segmented } from "../../../../shared/ui/actions";
import { EmptyState } from "../../../../shared/ui/display";
import { useState } from "react";
import { useTasks } from "../../stores";
import { TaskList } from "../containers/TaskList";
export function Tasks() {
  const items = useTasks((s) => s.items);
  const [filter, choose] = useState(0);
  const [category, setCategory] = useState("");
  const options = [...new Set(items.map((i) => i.category).filter(Boolean))];
  // حذف آخرین عضو یک دسته نباید کاربر را در فیلتری بدون گزینه نگه دارد.
  const active = options.includes(category) ? category : "";
  const list = items.filter(
    (t) =>
      (!filter || t.done === (filter === 2)) &&
      (!active || t.category === active),
  );
  return (
    <div className="max-w-3xl mx-auto">
      <header>
        <h1>کارهای من</h1>
      </header>
      <section>
        <div className="flex flex-wrap gap-2 p-4">
          <Segmented
            label="وضعیت کار"
            options={["همه", "در انتظار", "انجام‌شده"].map((label, i) => ({
              label,
              value: String(i),
            }))}
            value={String(filter)}
            onChange={(v) => choose(Number(v))}
          />
          <Select
            hideLabel
            label="فیلتر دسته‌بندی"
            wrapperClass="mr-auto max-w-full"
            className="bordered rounded-lg px-2 mr-auto max-w-full"
            aria-label="فیلتر دسته‌بندی"
            value={active}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">همه دسته‌ها</option>
            {options.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
        <TaskList items={list} />
        {!list.length && <EmptyState title="کاری در این فهرست نیست" />}
      </section>
    </div>
  );
}
