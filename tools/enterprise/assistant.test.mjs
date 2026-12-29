import test from "node:test";
import assert from "node:assert/strict";
import { mapReply } from "../../libs/enterprise/data/assistant.ts";
test("assistant rejects incomplete price cards", () => {
  const reply = {
    source: "کاتالوگ",
    text: "پاسخ",
    products: [],
    suggestions: [],
  };
  assert.deepEqual(mapReply(reply), reply);
  assert.throws(() => mapReply({ ...reply, products: [{ title: "X" }] }));
});
