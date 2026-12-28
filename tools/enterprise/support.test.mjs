import test from "node:test";
import assert from "node:assert/strict";
import { matches, mapSupport } from "../../libs/enterprise/data/support.ts";
const item = {
  category: "کاربری",
  question: "پی‌گیری",
  answer: "ثبت‌نام",
  visible: true,
};
const page = {
  version: 1,
  email: "",
  phone: "",
  address: "",
  hours: "",
  items: [item],
};
test("support search normalizes Persian typing and intersects category", () => {
  assert.deepEqual(matches(page.items, "پيگيري", "کاربری"), [item]);
  assert.deepEqual(matches(page.items, "ثبت نام", ""), [item]);
  assert.deepEqual(matches(page.items, "كاربري", "فایل"), []);
});
test("hidden FAQ is restricted to management responses", () => {
  const hidden = { ...page, items: [{ ...item, visible: false }] };
  assert.throws(() => mapSupport(hidden, false));
  assert.deepEqual(mapSupport(hidden, true), hidden);
  assert.deepEqual(mapSupport(page, false), page);
});
