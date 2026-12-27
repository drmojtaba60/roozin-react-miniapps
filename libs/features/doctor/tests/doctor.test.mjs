import test from "node:test";
import assert from "node:assert/strict";
import { slots, normalize } from "../model.ts";
test("رزرو هم‌زمان مسدود و پس از حذف آزاد می‌شود", () => {
  const time = slots(5, 100, [])[0];
  assert.equal(slots(5, 100, [{ day: 100, time }]).includes(time), false);
  assert.deepEqual(slots(5, 100, [{ day: 101, time }]), slots(5, 100, []));
  assert.equal(slots(5, 100, []).length, 6);
});
test("جستجوی فارسی", () =>
  assert.equal(normalize("چشم پزشكي"), normalize("چشم‌پزشکی")));
