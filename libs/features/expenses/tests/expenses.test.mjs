import test from "node:test";
import assert from "node:assert/strict";
import { parseAmount, report } from "../services/index.ts";
test("مبلغ با ارقام محلی و رد ورودی نادرست", () => {
  assert.equal(parseAmount("۱۲٬۵۰۰"), 12500);
  assert.equal(parseAmount("٣٠"), 30);
  for (const v of ["-2", "1.2", "1,2", "1e2", "۹۹۹۹۹۹۹۹۹۹۹۹۹۹۹۹۹"])
    assert.equal(parseAmount(v), 0);
});
test("گزارش ماهانه با مرز باز و جمع دقیق", () => {
  const r = report(
    [1, 2, 3].map((day) => ({ day, amount: day, category: "خرید" })),
    1,
    3,
  );
  assert.equal(r.total, 3n);
  assert.equal(r.totals.get("خرید"), 3n);
});
import { expenseReport, interval } from "../services/period.ts";
const key = (s) => Date.parse(s + "T00:00:00Z") / 86400000;
const sat = key("2025-03-22");
test("هفته از شنبه تا پایان جمعه است", () => {
  for (let i = 0; i < 7; i++)
    assert.deepEqual(interval(sat + i, "week"), { start: sat, end: sat + 7 });
  assert.equal(interval(sat - 1, "week").end, sat);
});
test("ماه شمسی و اسفند کبیسه", () => {
  const start = key("2025-03-21");
  assert.deepEqual(interval(start, "month"), { start, end: start + 31 });
  assert.deepEqual(interval(start - 1, "month"), {
    start: start - 30,
    end: start,
  });
});
test("روند دقیق، دسته‌ها و مرز دوره‌ها", () => {
  for (const period of ["day", "week", "month"]) {
    const { start, end } = interval(sat, period);
    const rows = [start - 1, start, end - 1, end].map((day, i) => ({
      day,
      amount: i === 1 ? Number.MAX_SAFE_INTEGER : 1,
      category: String(i),
    }));
    const r = expenseReport(rows, sat, period);
    assert.equal(r.previous, 1n);
    assert.equal(r.total, 9007199254740992n);
    assert.equal(r.trend.at(-1).total, r.total);
    assert.equal(r.trend.length, period === "day" ? 7 : 6);
    assert.equal(r.trend[0].total, 0n);
    assert.equal(r.categories[0][0], "1");
    assert.equal(r.list.length, 2);
  }
});
