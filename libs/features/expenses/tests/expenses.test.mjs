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
