import test from "node:test";
import assert from "node:assert/strict";
import { collection } from "../storage.ts";
import { taskSchema } from "../../features/tasks/schemas/task.ts";
import { draft } from "../../features/tasks/mappers/draft.ts";
import { storedExpenseSchema } from "../../features/expenses/schemas/expense.ts";
import { meetingSchema } from "../../features/calendar/schemas/meeting.ts";
import { noteSchema } from "../../features/notes/schemas/note.ts";
import { habitSchema } from "../../features/habits/schemas/habit.ts";

const base = { id: "a", title: "روزین" };
const task = { ...base, done: false };
const encode = (items, version = 0) =>
  JSON.stringify({ state: { items }, version });
const tick = () => new Promise((resolve) => setImmediate(resolve));
function database(raw) {
  return {
    raw,
    writes: 0,
    async get() {
      if (this.unreadable) throw Error("read");
      return this.raw;
    },
    async update(key, change) {
      await Promise.resolve();
      if (this.full) throw Error("quota");
      this.raw = change(this.raw);
      this.writes++;
    },
  };
}
const open = (db) => collection("tasks", taskSchema, draft, db).getState;
test("مهاجرت یک‌باره و حفظ ترتیب، فیلدهای اضافی و اولویت قبلی", async () => {
  const second = { ...task, id: "b", priority: 0, extra: true };
  const db = database(encode([task, second]));
  const state = open(db);
  state().save(second);
  await tick();
  assert.deepEqual(state().items, [draft(task), draft(second)]);
  assert.equal(JSON.parse(db.raw).version, 1);
  const reopened = open(db);
  await tick();
  assert.deepEqual(reopened().items, state().items);
  assert.equal(db.writes, 1);
});
test("ارتقای چهار مجموعه بدون تغییر اطلاعات و با مبلغ عددی", async () => {
  for (const [schema, item] of [
    [storedExpenseSchema, { ...base, amount: 123, category: "سایر", day: 1 }],
    [meetingSchema, { ...base, date: 1, time: "12:00", note: "", color: 0 }],
    [noteSchema, { ...base, body: "", updated: 1, pinned: false }],
    [habitSchema, { ...base, days: [1, 2] }],
  ]) {
    const db = database(JSON.stringify({ state: { items: [item] } }));
    collection("key", schema, undefined, db);
    await tick();
    assert.deepEqual(JSON.parse(db.raw), JSON.parse(encode([item], 1)));
  }
});
test("خرابی یا نسخهٔ آینده باعث بازنویسی نمی‌شود", async () => {
  for (const raw of [
    "{",
    null,
    encode({}),
    encode([task, task]),
    encode([task, base]),
    encode([], 2),
    encode([], -1),
  ]) {
    const db = database(raw);
    const state = open(db);
    await tick();
    assert.equal(
      state().storage.phase,
      raw === encode([], 2) ? "future" : "invalid",
    );
    state().save(task);
    state().remove(task.id);
    await tick();
    assert.equal(db.raw, raw);
    assert.equal(db.writes, 0);
    assert.deepEqual(state().items, []);
  }
});
test("خطای خواندن مستقل و تلاش دوباره بدون از دست دادن داده", async () => {
  const db = database(encode([task], 1));
  db.unreadable = true;
  const state = open(db),
    healthy = open(database());
  await tick();
  assert.equal(state().storage.phase, "readError");
  assert.equal(healthy().storage.phase, "ready");
  db.unreadable = false;
  await state().storage.retry();
  assert.deepEqual(state().items, [task]);
});
test("شکست ارتقا نسخهٔ قبلی را حفظ می‌کند", async () => {
  const db = database(encode([task]));
  db.full = true;
  const state = open(db);
  await tick();
  assert.equal(state().storage.phase, "migrationError");
  assert.equal(db.raw, encode([task]));
  db.full = false;
  await state().storage.retry();
  assert.equal(state().storage.phase, "ready");
  assert.equal(db.writes, 1);
});
test("خطای نوشتن و ذخیرهٔ آخرین تغییرات با تلاش دوباره", async () => {
  const db = database();
  const state = open(db);
  await tick();
  db.full = true;
  state().save(task);
  state().save({ ...task, done: true });
  await tick();
  assert.equal(state().storage.phase, "unsaved");
  assert.equal(state().items[0].done, true);
  db.full = false;
  await state().storage.retry();
  assert.equal(state().storage.phase, "ready");
  assert.deepEqual(JSON.parse(db.raw), {
    version: 1,
    state: { items: [{ ...task, done: true }] },
  });
});
test("نوشتن‌های پیاپی و حفاظت از تغییر تب دیگر", async () => {
  const db = database();
  const state = open(db);
  await tick();
  state().save(task);
  state().remove(task.id);
  await tick();
  assert.deepEqual(JSON.parse(db.raw), { version: 1, state: { items: [] } });
  db.raw = encode([task], 2);
  state().save(task);
  await tick();
  assert.equal(state().storage.phase, "unsaved");
  assert.equal(db.raw, encode([task], 2));
});
