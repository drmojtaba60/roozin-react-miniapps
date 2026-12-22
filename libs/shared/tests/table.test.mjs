import test from "node:test";
import assert from "node:assert/strict";
import { queryRows } from "../ui/table/model.ts";
const rows = [
  { title: "كتاب ۱۲", amount: 20 },
  { title: "کتاب ۲", amount: 3 },
  { title: "دفتر" },
];
const columns = [
  { id: "title", read: (r) => r.title },
  { id: "amount", read: (r) => r.amount },
];
test("جست‌وجوی حروف و ارقام فارسی و عربی", () =>
  assert.deepEqual(queryRows(rows, columns, "کتاب 12"), [rows[0]]));
test("ترتیب عددی بدون تغییر منبع و قرارگیری مقدار خالی در انتها", () => {
  const before = structuredClone(rows);
  assert.deepEqual(
    queryRows(rows, columns, "", { id: "amount", desc: false }),
    [rows[1], rows[0], rows[2]],
  );
  assert.deepEqual(
    queryRows(rows, columns, "", { id: "amount", desc: true }),
    before,
  );
  assert.deepEqual(rows, before);
});
