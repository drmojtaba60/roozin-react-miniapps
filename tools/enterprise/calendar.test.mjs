import test from "node:test";
import assert from "node:assert/strict";
import {
  iso,
  ordinal,
  parts,
  month,
  jump,
  clock,
  minutes,
} from "../../libs/enterprise/features/appointments/calendar.ts";
import { mapAppointment } from "../../libs/enterprise/data/appointments.ts";
test("Nowruz and Persian leap day share an unambiguous ISO day", () => {
  const n = ordinal("2025-03-21");
  assert.deepEqual(parts(n, "persian"), { year: 1404, month: 1, day: 1 });
  assert.deepEqual(parts(n - 1, "persian"), { year: 1403, month: 12, day: 30 });
  assert.equal(iso(month(n - 1, "persian").until), "2025-03-21");
  assert.equal(iso(jump(n, -1, "persian")), "2025-02-19");
});
test("month navigation clamps to leap February", () => {
  assert.equal(iso(jump(ordinal("2024-01-31"), 1, "gregory")), "2024-02-29");
  assert.equal(iso(jump(ordinal("2024-02-29"), 12, "gregory")), "2025-02-28");
});
test("complete Saturday-Friday weeks for both systems", () => {
  for (const type of ["persian", "gregory"])
    for (let i = 0; i < 36; i++) {
      const c = month(jump(ordinal("2025-01-01"), i, type), type);
      assert.equal(new Date(iso(c.begin)).getUTCDay(), 6);
      assert.ok(c.days.includes(c.until - 1) && c.days.includes(c.first));
      assert.equal(c.days.length % 7, 0);
      assert.equal(parts(c.until, type).day, 1);
    }
});
test("parses an all-day event and rejects invalid dates", () => {
  const details = {
    day: "2026-03-21",
    start: 0,
    end: 1440,
    title: "نوروز",
    kind: "personal",
    place: "",
    notes: "",
  };
  const row = { id: 1, version: 1, details };
  assert.deepEqual(mapAppointment(row), row);
  assert.throws(() =>
    mapAppointment({ ...row, details: { ...details, day: "2026-02-29" } }),
  );
  assert.equal(minutes(clock(945)), 945);
});
