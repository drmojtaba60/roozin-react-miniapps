import { habitSchema } from "../../schemas/habit";
import { useState } from "react";
import { useItems } from "../../stores";
import type { Item } from "../../types";
import { Editor, Heading, Actions } from "../../../../shared/Editor";
import { streak, toggle } from "../../services";
import { num } from "../../../../shared";
import { dueLabel, localDay, ms, number } from "../../../../shared/dates";
import { Check } from "lucide-react";
export function Habits() {
  const { items, save, remove } = useItems();
  const [draft, set] = useState<Item>();
  const today = localDay(),
    days = Array.from({ length: 7 }, (_, i) => today - 6 + i);
  const done = items.filter((i) => i.days.includes(today)).length;
  return (
    <div className="mini">
      <Heading
        title="عادت‌ها"
        label="عادت جدید"
        add={() => set({ id: crypto.randomUUID(), title: "", days: [] })}
      />
      <div className="summary">
        امروز · {dueLabel.format(today * ms)}
        <h2>
          {num(done)} از {num(items.length)} عادت انجام شد
        </h2>
        <progress max={items.length || 1} value={done} />
      </div>
      {!items.length && (
        <article>برای شروع یک عادت روزانه مثل پیاده‌روی بسازید.</article>
      )}
      {items.map((i) => (
        <section key={i.id}>
          <div className="bar">
            <div>
              <h2>{i.title}</h2>
              <small>{num(streak(i, today))} روز پیاپی</small>
            </div>
            <Actions
              title={i.title}
              edit={() => set(i)}
              remove={() => remove(i.id)}
            />
          </div>
          <div className="week">
            {days.map((d) => (
              <button
                key={d}
                title={dueLabel.format(d * ms)}
                aria-label={i.title + " " + dueLabel.format(d * ms)}
                aria-pressed={i.days.includes(d)}
                onClick={() => save(toggle(i, d))}
              >
                {today === d ? "امروز" : num(number(d))}
                {i.days.includes(d) ? <Check /> : <span>○</span>}
              </button>
            ))}
          </div>
        </section>
      ))}
      {draft && (
        <Editor
          fields={["title"]}
          title="عادت روزانه"
          schema={habitSchema}
          draft={draft}
          change={(title) => set({ ...draft, title })}
          close={() => set(undefined)}
          save={save}
        />
      )}
    </div>
  );
}
