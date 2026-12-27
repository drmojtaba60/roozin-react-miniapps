import test from "node:test";
import assert from "node:assert/strict";
import {
  examples,
  contact,
  summary,
  transition,
  stages,
  record,
  matches,
  phoneKey,
} from "../model.ts";
const rows = examples(100);
test("closed deals are excluded from open sales, only closed count toward win rate", () => {
  assert.deepEqual(summary(rows, 100), {
    open: 229000000,
    sales: 63000000,
    rate: 67,
    due: 3,
  });
  assert.equal(summary([], 100).rate, 0);
});
test("stage transitions preserve customer and add one event", () => {
  const c = rows[0],
    next = transition(c, stages[3]);
  assert.equal(transition(next, stages[3]), next);
  assert.equal(next.log.length, c.log.length + 1);
  assert.equal(c.stage, stages[0]);
  assert.equal(summary([next], 100).sales, c.amount);
});
test("Persian name and phone variations", () => {
  assert.ok(matches(rows[2], "مهسا كريمي"));
  assert.ok(matches(rows[2], "۰۹۰۰۰۰۰۰۰۰۲"));
  assert.equal(phoneKey("+98 912-1234567"), phoneKey("۰۹۱۲۱۲۳۴۵۶۷"));
});
test("invalid input rejected", () => {
  for (const patch of [
    { amount: -1 },
    { name: "  " },
    { phone: "abcd" },
    { stage: "x" },
    { email: "@" },
    { due: 1.2 },
  ])
    assert.equal(contact.safeParse({ ...rows[0], ...patch }).success, false);
});
test("completed follow-ups are excluded and retain history", () => {
  const c = record({ ...rows[0], due: undefined }, "انجام شد", 123);
  assert.equal(summary([c], 100).due, 0);
  assert.equal(c.log[0].at, 123);
  assert.ok(contact.safeParse(JSON.parse(JSON.stringify(c))).success);
});
