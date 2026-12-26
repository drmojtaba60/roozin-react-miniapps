import { expenseSchema } from "../../schemas/expense";
import { Input } from "../../../../shared/ui/fields";
import { MoneyInput } from "../../../../shared/ui/advanced";
import { useState } from "react";
import { useItems } from "../../stores";
import type { Item } from "../../types";
import { Editor, Heading, Actions } from "../../../../shared/Editor";
import { parseAmount } from "../../services";
import { DuePicker } from "../../../../shared/DuePicker";
import { localDay, ms, dueLabel } from "../../../../shared/dates";
import { ExpenseCharts } from "./ExpenseCharts";
import { expenseReport, type Period } from "../../services/period";
const money = (n: number | bigint) => n.toLocaleString("fa-IR") + " تومان";
export function Expenses() {
  const { items, save, remove } = useItems();
  const [cursor, move] = useState(localDay);
  const [draft, set] = useState<Item>();
  const [raw, type] = useState("");
  const amount = parseAmount(raw);

  const [period, change] = useState<Period>("month");
  const [sample, show] = useState(false);
  const demo = !items.length && sample;
  const data = expenseReport(demo ? sampleItems() : items, cursor, period);
  const { list } = data;
  function edit(i: Item) {
    set(i);
    type(i.amount ? String(i.amount) : "");
  }
  return (
    <div className="mini costs">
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

      {!items.length && (
        <div className="costPreview">
          <span>
            {demo
              ? "گزارش نمونه · این تراکنش‌ها ذخیره نمی‌شوند."
              : "برای آشنایی با گزارش‌ها می‌توانید داده‌های نمونه را ببینید."}
          </span>
          <button
            aria-pressed={demo}
            onClick={() => {
              show(!sample);
              move(localDay());
            }}
          >
            {demo ? "بازگشت به هزینه‌های من" : "نمایش گزارش نمونه"}
          </button>
        </div>
      )}
      <ExpenseCharts data={data} period={period} move={move} change={change} />
      <section className="costList">
        <h2>تراکنش‌های بازه {demo ? "· نمونه" : ""}</h2>
        {!list.length && <p>تراکنشی برای این بازه ثبت نشده است.</p>}
        {list.map((i) => (
          <div className="costRow" key={i.id}>
            <div>
              <strong>{i.title}</strong>
              <small>
                {i.category} · {dueLabel.format(i.day * ms)}
              </small>
            </div>
            <strong>{money(i.amount)}</strong>
            {!demo && (
              <Actions
                title={i.title}
                edit={() => edit(i)}
                remove={() => remove(i.id)}
              />
            )}
          </div>
        ))}
      </section>
      {draft && (
        <Editor
          title="جزئیات هزینه"
          schema={expenseSchema}
          draft={{ ...draft, amount: raw }}
          change={(title) => set({ ...draft, title })}
          fields={["title", "amount"]}
          close={() => set(undefined)}
          save={(data) => {
            show(false);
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

function sampleItems(): Item[] {
  const today = localDay();
  const labels = ["خوراک", "رفت‌وآمد", "خانه", "سلامت", "تفریح"];
  return Array.from({ length: 150 }, (_, i) => ({
    id: String(i),
    title: ["خرید روزانه", "تاکسی", "لوازم خانه", "داروخانه", "سینما"][i % 5],
    category: labels[i % 5],
    day:
      today -
      (i < 3
        ? 0
        : i < 22
          ? Math.ceil((i - 2) / 3)
          : 7 + Math.floor((i - 22) * 1.4)),
    amount: 10000 * (4 + ((i * 13 + 7) % 43)),
  }));
}
