import test from "node:test";
import assert from "node:assert/strict";
import {
  railLayout,
  railDestination,
  clampRail,
} from "../ui/nativeRailModel.ts";

test("قاب‌های استوری در عرض‌های مختلف فشرده نمی‌شوند", () => {
  for (const [width, count] of [[320, 3], [1030, 10], [1200, 11]]) {
    const layout = railLayout(width, 86, 11, 11);
    assert.equal(layout.visible, count);
    assert.equal(layout.last, 11 - count);
    assert.ok(layout.stride - 16 >= 86);
  }
});

test("اندازهٔ ردیف برای موبایل، دسکتاپ و فهرست خالی", () => {
  assert.deepEqual(railLayout(320, 218, 5, 8), {
    visible: 1,
    last: 7,
    stride: 336,
  });
  assert.equal(railLayout(320, 156, 6, 0).last, 0);
  assert.equal(railLayout(1400, 156, 6, 10).visible, 6);
  assert.equal(railLayout(1400, 218, 5, 8).last, 3);
  assert.equal(railLayout(900, 156, 6, 2).visible, 2);
});
test("پیمایش با صفحه‌کلید در دو جهت و مرزهای فهرست", () => {
  const move = (key, rtl = true) => railDestination(key, 2, 6, 3, rtl);
  assert.equal(move("ArrowLeft"), 3);
  assert.equal(move("ArrowRight"), 1);
  assert.equal(move("ArrowRight", false), 3);
  assert.equal(move("PageDown"), 5);
  assert.equal(clampRail(move("PageUp"), 6), 0);
  assert.equal(move("Home"), 0);
  assert.equal(move("End"), 6);
  assert.equal(move("Tab"), undefined);
  assert.equal(clampRail(7.7, 6), 6);
});
test("آخرین موقعیت با لبهٔ آخرین کارت هم‌تراز است", () => {
  for (const width of [280, 520, 768, 1024, 1440]) {
    const { stride, last } = railLayout(width, 218, 5, 8);
    assert.ok(Math.abs(8 * stride - 16 - (width + stride * last)) < 0.001);
  }
});
