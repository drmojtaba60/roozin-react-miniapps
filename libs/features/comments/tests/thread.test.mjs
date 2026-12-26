import { threadRows } from "../../../shared/ui/thread.ts";
import test from "node:test";
import assert from "node:assert/strict";
const rows = [
  { id: "1", parent: null, created: 1, likes: 5 },
  { id: "2", parent: "1", created: 2 },
  { id: "3", parent: "2", created: 3 },
  { id: "4", parent: null, created: 4, likes: 0 },
];
test("مرتب‌سازی ریشه‌ها، بدون تغییر ترتیب گفتگو", () => {
  assert.deepEqual(
    threadRows(rows, new Set(), "new").map((r) => r.item.id),
    ["4", "1", "2", "3"],
  );
  assert.deepEqual(
    threadRows(rows, new Set(), "popular").map((r) => r.depth),
    [0, 1, 2, 0],
  );
});
test("بستن شاخه و حفظ پاسخ زیر نظر حذف شده", () => {
  const items = rows.map((c) => ({ ...c, deleted: c.id === "2" }));
  assert.equal(threadRows(items, new Set(), "old")[2].item.id, "3");
  assert.deepEqual(
    threadRows(items, new Set(["2"]), "old").map((r) => r.item.id),
    ["1", "2", "4"],
  );
});
test("پاسخ‌های عمیق بدون بازگشت پشته", () => {
  const chain = Array.from({ length: 12000 }, (_, i) => ({
    id: String(i),
    parent: i ? String(i - 1) : null,
  }));
  assert.equal(threadRows(chain, new Set(), "old").at(-1).depth, 11999);
});
