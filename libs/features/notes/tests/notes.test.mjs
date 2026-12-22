import test from "node:test";
import assert from "node:assert/strict";
import { search } from "../services/index.ts";
test("یکسان‌سازی حروف و تقدم یادداشت سنجاق‌شده", () => {
  const a = { title: "كتاب", body: "", updated: 2, pinned: false },
    b = { ...a, pinned: true, updated: 1 };
  assert.deepEqual(search([a, b], "کتاب"), [b, a]);
});
