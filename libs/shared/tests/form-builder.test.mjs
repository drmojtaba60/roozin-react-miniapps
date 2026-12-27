import test from "node:test";
import assert from "node:assert/strict";
import {
  sample,
  schema,
  make,
  place,
  discard,
  evaluate,
  dependencyOK,
} from "../forms/builder.ts";
test("form JSON round trip and validation", () => {
  assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(sample))), sample);
  for (const fields of [
    [...sample.fields, sample.fields[0]],
    [make("text", "constructor")],
    [{ ...make("radio", "x"), choices: "x\nx" }],
    [{ ...make("text", "x"), kind: "html" }],
  ])
    assert.equal(schema.safeParse({ ...sample, fields }).success, false);
});
test("native insertion and reorder use final indexes without mutation", () => {
  const list = place(sample.fields, make("number", "cost"), 1);
  assert.equal(list[1].id, "cost");
  assert.equal(place(list, list[0], 4)[4].id, "name");
  assert.equal(list.length, 7);
  assert.equal(sample.fields.length, 6);
});
test("invalid conditional order blocked and deleting parent clears condition", () => {
  assert.equal(dependencyOK(place(sample.fields, sample.fields[3], 0)), false);
  assert.equal(
    discard(sample.fields, "type").find((f) => f.id === "city").when,
    undefined,
  );
});
test("hidden answers omitted, visible answers required", () => {
  const result = evaluate(sample.fields, {
    type: "آنلاین",
    city: "تهران",
    mail: "bad",
  });
  assert.ok(!("city" in result.answers));
  assert.ok(!("city" in result.errors));
  assert.ok(result.errors.mail && result.errors.ok);
  assert.ok(evaluate(sample.fields, { type: "حضوری" }).errors.city);
});
test("nested conditions ignore hidden parents", () => {
  const list = [
    make("check", "a"),
    { ...make("check", "b"), when: { id: "a", value: "بله" } },
    { ...make("text", "c"), when: { id: "b", value: "خیر" } },
  ];
  assert.deepEqual(
    evaluate(list, {}).visible.map((f) => f.id),
    ["a"],
  );
});
test("Persian numerals and invalid choices", () => {
  const list = [
    make("number", "count"),
    make("phone", "tel"),
    make("rating", "stars"),
  ];
  const result = evaluate(list, {
    count: "۱۲۳",
    tel: "۰۹۱۲۱۲۳۴۵۶۷",
    stars: "9",
  });
  assert.equal(result.answers.count, "123");
  assert.deepEqual(Object.keys(result.errors), ["stars"]);
});
