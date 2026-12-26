import test from "node:test";
import assert from "node:assert/strict";
import {
  slideIndex,
  slideWindow,
  swipeStep,
} from "../ui/nativeCarouselModel.ts";

test("فهرست خالی، تک تصویر و اندیس اولیه", () => {
  assert.equal(slideIndex(0, 0, true), -1);
  assert.deepEqual(slideWindow(0, 0, true), []);
  assert.deepEqual(slideWindow(0, 1, true), [{ index: 0, offset: 0 }]);
  assert.equal(slideIndex(NaN, 3, false), 0);
  assert.equal(slideIndex(12, 4, false), 3);
});
test("مرزهای حلقه و حفظ نمای فعال با خاموش شدن حلقه", () => {
  for (const [position, index] of [
    [-1, 3],
    [4, 0],
    [9, 1],
    [-10, 2],
  ]) {
    const current = slideIndex(position, 4, true);
    assert.equal(current, index);
    assert.equal(
      slideWindow(current, 4, false).find((x) => x.offset === 0).index,
      index,
    );
  }
  assert.equal(slideIndex(-1, 4, false), 0);
  assert.deepEqual(
    slideWindow(0, 4, false).map((x) => x.index),
    [0, 1],
  );
  assert.deepEqual(
    slideWindow(3, 4, false).map((x) => x.index),
    [2, 3],
  );
});
test("نمای اصلی حتی در گالری بزرگ فقط سه تصویر دارد", () => {
  assert.deepEqual(
    slideWindow(0, 10000, true).map((x) => x.index),
    [9999, 0, 1],
  );
  assert.deepEqual(
    slideWindow(1, 2, true).map((x) => x.index),
    [0, 1, 0],
  );
});
test("حرکت کوتاه و عمودی اسلاید را عوض نمی‌کند و جهت پیمایش در RTL برعکس است", () => {
  assert.equal(swipeStep(10, 0, 300, true), 0);
  assert.equal(swipeStep(100, 120, 400, true), 0);
  assert.equal(swipeStep(90, 5, 800, true), 1);
  assert.equal(swipeStep(90, 5, 800, false), -1);
  assert.equal(swipeStep(-90, 5, 800, true), -1);
});
