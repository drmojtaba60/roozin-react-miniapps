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
          {["همه", "در انتظار", "انجام‌شده"].map((f, i) => (
            <button
              key={f}
              className={filter === i ? "active" : ""}
              onClick={() => choose(i)}
            >
              {f}
            </button>
          ))}
          <select
            className="bordered rounded-lg px-2 mr-auto max-w-full"
            aria-label="فیلتر دسته‌بندی"
            value={active}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">همه دسته‌ها</option>
            {options.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <TaskList items={list} />
        {!list.length && <article>کاری در این فهرست نیست</article>}
      </section>
    </div>
  );
}
