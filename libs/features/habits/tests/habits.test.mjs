import test from "node:test";
import assert from "node:assert/strict";
import { streak, toggle } from "../services/index.ts";
test("زنجیره و لغو ثبت بدون دستکاری سابقه", () => {
  const h = { days: [1, 3, 4] };
  assert.equal(streak(h, 5), 2);
  assert.equal(streak(toggle(h, 5), 5), 3);
  assert.equal(streak(h, 6), 0);
  assert.deepEqual(toggle(toggle(h, 5), 5), h);
});
