import test from "node:test";
import assert from "node:assert/strict";
import { erase, count, clean } from "../model.ts";
const a = { id: "a", mine: true, body: "test", parent: null },
  b = { id: "b", mine: false, parent: "a" };
test("شمارش مستقل از پاسخ‌های تودرتو و حفظ فرزند", () => {
  assert.equal(count([a, b]), 1);
  const next = erase([a, b], "a");
  assert.equal(count(next), 0);
  assert.equal(next[0].body, "");
  assert.equal(next[1], b);
});
test("حذف فقط برای نویسنده", () => {
  assert.deepEqual(erase([a], "a"), []);
  assert.deepEqual(erase([b], "b"), [b]);
});
test("جستجوی فارسی و انگلیسی", () =>
  assert.equal(clean("React برنامه‌نويسي"), clean("react برنامه نویسی")));
