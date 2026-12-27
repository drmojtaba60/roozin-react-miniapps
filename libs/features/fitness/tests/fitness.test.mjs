import test from "node:test";
import assert from "node:assert/strict";
import {
  sample,
  calendar,
  due,
  key,
  weekday,
  shift,
  schema,
} from "../model.ts";
const now = new Date(2026, 11, 26, 18, 0);
test("شنبه و تغییر سال", () => {
  assert.equal(weekday(now), 0);
  assert.equal(key(shift(now, 7)), "20270102");
});
test("اعلان فقط زمان فعال و تمرین ناتمام", () => {
  const d = sample();
  assert.equal(due(d, now), null);
  d.plan[0].alert = true;
  assert.equal(due(d, now), "20261226-18:00");
  d.done[key(now)] = d.plan[0].moves.map((m) => m.id);
  assert.equal(due(d, now), null);
  assert.ok(due(d, new Date(2027, 0, 2, 18)));
});
test("برنامه تقویم از نوبت بعدی و دارای هشدار هفتگی است", () => {
  const d = sample();
  assert.doesNotMatch(calendar(d, now), /BEGIN:VEVENT/);
  d.plan[0].alert = true;
  const result = calendar(d, now);
  assert.match(result, /DTSTART:20270102T180000/);
  assert.match(result, /RRULE:FREQ=WEEKLY/);
  assert.match(result, /TRIGGER:PT0S/);
});
test("ساعت نامعتبر رد می‌شود", () => {
  const d = sample();
  d.plan[0].time = "27:00";
  assert.equal(schema.safeParse(d).success, false);
});
