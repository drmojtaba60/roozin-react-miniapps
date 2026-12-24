import test from "node:test";
import assert from "node:assert/strict";
import { taskSchema } from "../../features/tasks/schemas/task.ts";
import { noteSchema } from "../../features/notes/schemas/note.ts";
import { expenseSchema } from "../../features/expenses/schemas/expense.ts";
import { habitSchema } from "../../features/habits/schemas/habit.ts";
import { meetingSchema } from "../../features/calendar/schemas/meeting.ts";
const base = { id: "a", title: "  برنامه‌ریزی  " };
const task = { ...base, done: false };
const expense = { ...base, day: 0, amount: "۱۲٬۳۴۵", category: "  " };
const meeting = { ...base, date: 0, time: "23:59", color: 0, note: "" };
const note = { ...base, body: " متن\n  ", pinned: true, updated: 1 };
const habit = { ...base, days: [1, 3] };
for (const [schema, item, name] of [
  [taskSchema, task, "کار"],
  [expenseSchema, expense, "هزینه"],
  [meetingSchema, meeting, "ملاقات"],
  [noteSchema, note, "یادداشت"],
  [habitSchema, habit, "عادت"],
]) {
  test(name + "؛ پاک‌سازی عنوان و رد ورودی نامرئی", () => {
    assert.equal(schema.parse(item).title, "برنامه‌ریزی");
    for (const title of ["", "  ", "‌", "\u200f"])
      assert.equal(schema.safeParse({ ...item, title }).success, false);
  });
}
test("هزینهٔ فارسی، دستهٔ پیش‌فرض و مبلغ نامعتبر", () => {
  const clean = expenseSchema.parse(expense);
  assert.equal(clean.amount, 12345);
  assert.equal(clean.category, "سایر");
  for (const amount of ["0", "-۳", "۲.۵", "¹", "۱,۲", "۹۹۹۹۹۹۹۹۹۹۹۹۹۹۹۹"])
    assert.equal(
      expenseSchema.safeParse({ ...expense, amount }).success,
      false,
    );
});
test("مرز ساعت، اولویت و تاریخ", () => {
  for (const time of ["", "24:00", "12:60", "9:00"])
    assert.equal(meetingSchema.safeParse({ ...meeting, time }).success, false);
  for (const invalid of [{ priority: 3 }, { due: 1.5 }, { due: Infinity }])
    assert.equal(taskSchema.safeParse({ ...task, ...invalid }).success, false);
  assert.equal(noteSchema.parse(note).body, note.body);
  assert.deepEqual(habitSchema.parse(habit).days, habit.days);
});
