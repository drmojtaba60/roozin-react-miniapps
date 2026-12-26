import test from "node:test";
import assert from "node:assert/strict";
import { moveItem } from "../ui/moveItem.ts";

const lists = [
  {
    id: "a",
    title: "اول",
    items: ["1", "2", "3"].map((id) => ({ id, title: id, note: "متن" })),
  },
  { id: "b", title: "دوم", items: [] },
];
const ids = (result) => result.map((list) => list.items.map((item) => item.id));
test("انتقال به فهرست خالی و بازگشت به وسط فهرست بدون تغییر ورودی", () => {
  const moved = moveItem(lists, "2", { listId: "b", index: 0 });
  assert.deepEqual(ids(moved), [["1", "3"], ["2"]]);
  assert.equal(moved[1].items[0], lists[0].items[1]);
  assert.deepEqual(moveItem(moved, "2", { listId: "a", index: 1 }), lists);
  assert.deepEqual(ids(lists), [["1", "2", "3"], []]);
});
test("مرتب‌سازی رو به بالا و پایین", () => {
  assert.deepEqual(ids(moveItem(lists, "1", { listId: "a", index: 3 })), [
    ["2", "3", "1"],
    [],
  ]);
  assert.deepEqual(ids(moveItem(lists, "3", { listId: "a", index: 0 })), [
    ["3", "1", "2"],
    [],
  ]);
});
test("مقصد نامعتبر یا رها کردن سر جای قبلی بدون تغییر است", () => {
  for (const [id, listId, index] of [
    ["1", "a", 1],
    ["4", "a", 0],
    ["1", "x", 0],
    ["1", "b", 1],
    ["1", "a", -1],
    ["1", "a", 1.5],
  ]) {
    assert.equal(moveItem(lists, id, { listId, index }), lists);
  }
});
