import test from "node:test";
import assert from "node:assert/strict";
import { initial, toggle, left, finish, reset, display } from "../model.ts";
test("مکث، بازیابی و ادامه دقیق", () => {
  const s = toggle(initial, 1000);
  const paused = toggle(s, 62500);
  assert.equal(left(paused, 100000), 1438500);
  const resumed = toggle(JSON.parse(JSON.stringify(paused)), 200000);
  assert.equal(display(left(resumed, 200500)), "23:58");
});
test("پایان پس از خواب مرورگر یک بار ثبت می‌شود", () => {
  const s = toggle({ ...initial, task: "الف" }, 0);
  const next = finish(s, 9000000);
  assert.equal(next.history[0].at, 1500000);
  assert.equal(next.phase, "short");
  assert.equal(finish(next, 9000000).history.length, 1);
});
test("استراحت بلند در چهارمین دوره و بدون امتیاز برای رد کردن", () => {
  let s = initial;
  for (let i = 0; i < 4; i++) {
    s = finish(toggle(s, 0), 1500000);
    assert.equal(s.phase, i === 3 ? "long" : "short");
    s = finish(toggle(s, 0), 900000);
  }
  assert.equal(s.round, 0);
  assert.equal(reset(s, "short").history.length, 4);
});
