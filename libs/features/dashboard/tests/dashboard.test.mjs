import { summarize } from "../services/index.ts";
import test from "node:test";
import assert from "node:assert/strict";
test("تفکیک کارهای معوق، بدون تاریخ و تکمیل‌شده و مرز باز نمودار", () => {
  const r = summarize(
    [
      { done: false, due: 9 },
      { done: false },
      { done: true, due: 10 },
      { done: false, due: 10 },
      { done: false, due: 12 },
    ],
    [{ date: 11 }, { date: 12 }],
    10,
    2,
  );
  assert.deepEqual(r, {
    done: 1,
    late: 1,
    remaining: 3,
    days: [
      { day: 10, tasks: 1, meetings: 0 },
      { day: 11, tasks: 0, meetings: 1 },
    ],
  });
});
test("داشبورد خالی شمارندهٔ ساختگی ندارد", () => {
  const r = summarize([], [], 1, 7);
  assert.equal(r.days.length, 7);
  assert.equal(r.done + r.remaining + r.late, 0);
});
import { expenseBreakdown } from "../services/index.ts";
test("گزارش دسته‌ها مجموع دقیق را حفظ می‌کند", () => {
  const data = new Map([
    ["a", 1n],
    ["b", 2n],
    ["c", 3n],
    ["d", 4n],
    ["e", 9007199254740993n],
    ["f", 5n],
  ]);
  const rows = expenseBreakdown(data);
  assert.deepEqual(
    rows.map(([, v]) => v),
    [9007199254740993n, 5n, 4n, 3n, 3n],
  );
  assert.equal(data.size, 6);
  assert.deepEqual(expenseBreakdown(new Map()), []);
});
