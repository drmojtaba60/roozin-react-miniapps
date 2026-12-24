import test from "node:test";
import assert from "node:assert/strict";
import { rangeFor } from "../ui/calendar/model.ts";
const day = (m, d) => Date.UTC(2024, m - 1, d) / 86400000;
test("روز یکسان در اسفند و فوریهٔ کبیسه", () => {
  const d = day(2, 29);
  const g = rangeFor(d, "gregory"),
    p = rangeFor(d, "persian");
  assert.equal(g.end - g.start, 29);
  assert.equal(g.end, day(3, 1));
  assert.equal(p.end, day(3, 20));
  assert.equal(rangeFor(p.end, "persian").start, p.end);
});
