import test from "node:test";
import assert from "node:assert/strict";
import { template, start, transition, choices } from "../flowModel.ts";
const f = { ...template("test"), state: "منتشر شده", version: 1 };
test("پیش‌نویس و بایگانی قابل اجرا نیستند", () => {
  for (const state of ["بایگانی", "پیش‌نویس"])
    assert.throws(() => start({ ...f, state }, "a"));
});
test("اصلاح، تأیید و خاتمه", () => {
  let r = start(f, "a");
  for (const action of ["تکمیل", "رد", "تکمیل", "تأیید", "تکمیل"])
    r = transition(r, action);
  assert.equal(r.status, "تکمیل");
  assert.equal(r.log.length, 6);
  assert.deepEqual(choices(r), []);
});
test("توقف و ادامه و استقلال نسخه", () => {
  const plan = structuredClone(f);
  const r = transition(start(plan, "b"), "توقف");
  plan.steps[0].name = "new";
  assert.notEqual(r.steps[0].name, "new");
  assert.throws(() => transition(r, "تکمیل"));
  assert.equal(transition(r, "ادامه").status, "فعال");
  assert.equal(transition(r, "لغو").status, "لغو شده");
});
