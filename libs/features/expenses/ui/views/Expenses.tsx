import { expenseSchema } from "../../schemas/expense";
import { Input } from "../../../../shared/ui/fields";
import { MoneyInput } from "../../../../shared/ui/advanced";
import { useState } from "react";
import { useItems } from "../../stores";
import type { Item } from "../../types";
import { Editor, Heading, Actions } from "../../../../shared/Editor";
import { parseAmount, report } from "../../services";
import { DuePicker } from "../../../../shared/DuePicker";
import {
  localDay,
  ms,
  month,
  monthRange,
  dueLabel,
} from "../../../../shared/dates";
import { ChevronLeft, ChevronRight } from "lucide-react";
const money = (n: number | bigint) => n.toLocaleString("fa-IR") + " تومان";
export function Expenses() {
  const { items, save, remove } = useItems();
  const [cursor, move] = useState(localDay);
  const [draft, set] = useState<Item>();
  const [raw, type] = useState("");
  const amount = parseAmount(raw);
  const { start, end } = monthRange(cursor);
  const { list, totals, total } = report(items, start, end);
  function edit(i: Item) {
    set(i);
    type(i.amount ? String(i.amount) : "");
  }
  return (
    <div className="mini">
      <Heading
        title="هزینه‌ها"
        label="ثبت هزینه"
        add={() =>
          edit({
            id: crypto.randomUUID(),
            title: "",
            amount: 0,
            category: "",
            day: localDay(),
          })
        }
      />
      <div className="summary">
        <div className="bar">
          <button aria-label="ماه قبل" onClick={() => move(start - 1)}>
            <ChevronRight />
          </button>
          {month.format(cursor * ms)}
          <button aria-label="ماه بعد" onClick={() => move(end)}>
            <ChevronLeft />
          </button>
        </div>
        <h2>مجموع هزینه‌ها · {money(total)}</h2>
        <div className="tags">
          {Array.from(totals, ([c, n]) => (
            <span key={c}>
              {c} · {money(n)}
            </span>
          ))}
        </div>
      </div>
      {!list.length && (
        <article>هنوز هزینه‌ای برای این ماه ثبت نشده است.</article>
      )}
      {list.map((i) => (
        <section className="bar" key={i.id}>
          <div>
            <strong>{i.title}</strong>
            <small>
              {i.category} · {dueLabel.format(i.day * ms)}
            </small>
          </div>
          <strong>{money(i.amount)}</strong>
          <Actions
            title={i.title}
            edit={() => edit(i)}
            remove={() => remove(i.id)}
          />
        </section>
      ))}
      {draft && (
        <Editor
          title="جزئیات هزینه"
          schema={expenseSchema}
          draft={{ ...draft, amount: raw }}
          change={(title) => set({ ...draft, title })}
          fields={["title", "amount"]}
          close={() => set(undefined)}
          save={(data) => {
            save(data);
            move(data.day);
          }}
        >
          {(errors) => (
            <>
              <MoneyInput
                name="amount"
                label="مبلغ به تومان"
                required
                value={raw}
                onChange={(e) => type(e.target.value)}
                hint={amount ? money(amount) : undefined}
                error={errors.amount}
              />
              <Input
                label="دسته‌بندی"
                placeholder="مثلاً حمل‌ونقل"
                value={draft.category}
                onChange={(e) => set({ ...draft, category: e.target.value })}
              />
              <DuePicker
                label="تاریخ هزینه"
                clearable={false}
                value={draft.day}
                onChange={(day) => set({ ...draft, day: day ?? localDay() })}
              />
            </>
          )}
        </Editor>
      )}
    </div>
  );
}
