import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  create,
  insert,
  arrange,
  geometry,
  pack,
  reorder,
  history,
  schema,
  kinds,
} from "../model.ts";
const list = initial.widgets;
const valid = (widgets) => schema.safeParse({ ...initial, widgets }).success;
test("resize clamps to available space on RTL grid", () => {
  const card = list[1];
  assert.equal(geometry(card, 9, -2, true).w, 4);
  assert.equal(geometry(card, -10, 12, true).w, 3);
  assert.equal(geometry(card, 0, 12, true).h, 10);
  assert.equal(geometry(card, -20, -10, false).x, 0);
});
test("overlapping cards move down, target stays and source is immutable", () => {
  const target = geometry(list[0], 4, 0, false);
  const result = arrange(list, target);
  assert.ok(valid(result));
  assert.equal(result.find((w) => w.id === "progress").y, 5);
  assert.equal(list[1].y, 0);
  assert.deepEqual(
    result.find((w) => w.id === "trend"),
    target,
  );
});
test("32 widgets survive insert, repeated movement, resize and packing", () => {
  let cards = [];
  for (let i = 0; i < 32; i++)
    cards = insert(cards, create(kinds[i % 8], String(i)));
  for (let i = 0; i < 160; i++) {
    cards = arrange(
      cards,
      geometry(cards[i % 32], (i % 9) - 4, (i % 13) - 6, i % 2 === 0),
    );
    assert.ok(valid(cards));
  }
  assert.ok(valid(pack(cards)));
  assert.ok(!valid(insert(cards, create("timer", "extra"))));
});
test("mobile reorder preserves dimensions", () => {
  const cards = reorder(list, "memo", 0);
  assert.equal(cards[0].id, "memo");
  assert.equal(cards[0].w, 4);
  assert.ok(valid(cards));
});
test("imports reject invalid content, overlap and duplicate ids", () => {
  assert.ok(valid(list));
  for (const patch of [
    { id: "memo" },
    { x: 8 },
    { x: 1 },
    { color: "red" },
    { kind: "script" },
    { option: 4 },
    { minutes: 0 },
    { content: "a".repeat(2001) },
  ])
    assert.ok(!valid([{ ...list[0], ...patch }, ...list.slice(1)]));
  assert.ok(!schema.safeParse({ ...initial, version: 2 }).success);
});
test("undo redo and branching", () => {
  const s = { board: initial, past: [], future: [] };
  const next = history(s, { ...initial, widgets: [] });
  const back = history(next, "undo");
  assert.deepEqual(back.board, initial);
  assert.deepEqual(history(back, "redo"), next);
  assert.deepEqual(history(back, { ...initial, title: "جدید" }).future, []);
});
