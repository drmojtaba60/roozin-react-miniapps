import test from "node:test";
import assert from "node:assert/strict";
import { chartScale } from "../ui/chartScale.ts";
const row = (values) => ({ label: "a", values });
test("multiple series share a zero baseline", () => {
  const { ticks, y } = chartScale([row([-10, 0]), row([2, 30])], 2);
  assert.deepEqual(ticks, [30, 20, 10, 0, -10]);
  assert.equal(y(30), 0);
  assert.equal(y(-10), 100);
  assert.equal(y(0), 75);
});
test("zero, negative and constant data", () => {
  assert.equal(chartScale([row([0])], 1).y(0), 100);
  assert.equal(chartScale([row([-3])], 1).y(0), 0);
  assert.equal(chartScale([row([5, 5])], 2).y(5), 0);
});
test("empty, unmatched and non-finite values", () => {
  assert.equal(chartScale([], 0), null);
  for (const values of [[], [1, 2], [NaN], [Infinity]])
    assert.equal(chartScale([row(values)], 1), null);
});
import { pieSlices } from "../ui/chartScale.ts";
test("pie segments preserve positions and zero shares", () => {
  assert.deepEqual(pieSlices([1, 0, 3]), {
    total: 4,
    slices: [
      { start: 0, share: 0.25 },
      { start: 0.25, share: 0 },
      { start: 0.25, share: 0.75 },
    ],
  });
  assert.equal(pieSlices([3]).slices[0].share, 1);
});
test("empty and zero totals avoid division by zero", () => {
  assert.equal(pieSlices([]).total, 0);
  assert.equal(pieSlices([0]).slices[0].share, 0);
});
test("reject invalid pie data", () => {
  for (const v of [
    [-1, 2],
    [NaN],
    [Infinity],
    [Number.MAX_VALUE, Number.MAX_VALUE],
  ])
    assert.equal(pieSlices(v), null);
});
test("محور شمارش، برچسب‌های صحیح و محدودهٔ کافی دارد", () => {
  const scale = chartScale([row([0, 9])], 2, true);
  assert.deepEqual(scale.ticks, [12, 9, 6, 3, 0]);
  assert.equal(scale.y(9), 25);
});
