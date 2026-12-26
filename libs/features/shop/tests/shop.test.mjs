import { test } from "node:test";
import assert from "node:assert/strict";
import {
  summary,
  sale,
  normalize,
  recentViews,
  addComparison,
} from "../model.ts";
test("مقایسه بدون تکرار تا سه کالا", () => {
  const ids = addComparison(["a", "b"], "c");
  assert.deepEqual(ids, ["a", "b", "c"]);
  assert.deepEqual(addComparison(["a"], "a"), ["a"]);
  assert.deepEqual(addComparison(ids, "d"), ids);
});
test("هشت بازدید آخر به ترتیب جدیدترین", () => {
  assert.deepEqual(recentViews(["a", "b"], "b"), ["b", "a"]);
  assert.deepEqual(recentViews([..."abcdefgh"], "i"), [..."iabcdefg"]);
});
const p = { id: "a", price: 1250000, off: 20, stock: 2 };
test("تخفیف و سقف موجودی", () => {
  assert.equal(sale(p), 1000000);
  const bill = summary([p], { a: 3 }, false);
  assert.equal(bill.count, 2);
  assert.equal(bill.discount, 500000);
  assert.equal(bill.total, 2000000);
});
test("حمل عادی، فوری و سبد خالی", () => {
  assert.equal(summary([p], {}, true).total, 0);
  assert.equal(summary([p], { a: 1 }, false).total, 1059000);
  assert.equal(summary([p], { a: 2 }, true).total, 2115000);
  assert.equal(summary([{ ...p, stock: 0 }], { a: 1 }, false).count, 0);
});
test("جستجوی مدل و رقم فارسی", () => {
  assert.equal(normalize("کيف A-۱۲"), normalize("كيف a12"));
});
