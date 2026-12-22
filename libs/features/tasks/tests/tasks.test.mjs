import test from "node:test";
import assert from "node:assert/strict";
import { groupByDay } from "../services/group.ts";
import { draft } from "../mappers/draft.ts";
import { monthRange, ms, number } from "../../../shared/dates.ts";
test("کار قدیمی بدون سررسید در تقویم نمی‌آید", () => {
  const old = draft({ title: "نمونه", done: false, id: "a" });
  assert.equal(old.priority, 1);
  const tasks = [
    old,
    { ...old, id: "b", due: 12 },
    { ...old, id: "c", due: 12, done: true },
  ];
  assert.deepEqual([...groupByDay(tasks)], [[12, tasks.slice(1)]]);
});
test("مرز نوروز در اسفند کبیسه و عادی", () => {
  for (const [year, date, length] of [
    [2025, 21, 30],
    [2026, 21, 29],
  ]) {
    const d = Date.UTC(year, 2, date) / ms;
    assert.equal(number(d), 1);
    assert.equal(monthRange(d - 1).start, d - length);
    assert.equal(monthRange(d - 1).end, d);
  }
});
