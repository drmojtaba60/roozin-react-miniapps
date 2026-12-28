import test from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  shape,
  vertices,
  edge,
  frame,
  without,
  layer,
  zoomAt,
  parseBoard,
  stroke,
} from "../whiteboard.ts";
const a = { ...shape("rect", "a", 0, 0), w: 100, h: 50 };
const b = { ...a, id: "b", x: 200 };
const arrow = {
  ...shape("arrow", "link", 0, 0),
  ...stroke([
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ]),
  a: "a",
  b: "b",
};
test("connections follow translated and rotated bounds", () => {
  assert.deepEqual(vertices(arrow, [a, b]), [
    { x: 100, y: 25 },
    { x: 200, y: 25 },
  ]);
  assert.equal(vertices(arrow, [{ ...a, x: 30 }, b])[0].x, 130);
  assert.equal(vertices(arrow, [{ ...a, angle: 90 }, b])[0].x, 75);
  assert.equal(frame([{ ...a, angle: 90 }]).h, 100);
});
test("diamond and ellipse edges are not bounding box corners", () => {
  assert.equal(edge({ ...a, kind: "diamond" }, { x: 100, y: 50 }).x, 75);
  assert.ok(
    Math.abs(
      edge({ ...a, kind: "oval" }, { x: 100, y: 50 }).x -
        50 -
        50 / Math.sqrt(2),
    ) < 1e-8,
  );
});
test("zoom retains pointer anchor at both limits", () => {
  for (const z of [0.001, 2, 100]) {
    const v = zoomAt({ x: 20, y: 12, z: 2 }, { x: 80, y: 112 }, z);
    assert.ok(
      Math.abs((80 - v.x) / v.z - 30) < 1e-8 && v.z >= 0.08 && v.z <= 6,
    );
  }
});
test("deleting a shape also removes incident links", () =>
  assert.deepEqual(without([a, b, arrow], ["b"]), [a]));
test("moving selection preserves relative stacking order", () => {
  const items = [a, b, arrow];
  assert.deepEqual(layer(items, ["a", "link"], true), [b, a, arrow]);
  assert.deepEqual(layer(items, ["b"], false), [b, a, arrow]);
  assert.equal(items[0], a);
});
test("vertical freehand stroke round trip and resize", () => {
  const points = [
    { x: -3, y: 7 },
    { x: -3, y: 17 },
  ];
  const pen = { ...shape("pen", "p", 0, 0), ...stroke(points) };
  assert.deepEqual(vertices(pen, []), points);
  assert.equal(vertices({ ...pen, h: 40 }, [])[1].y, 47);
});
test("import validates IDs, references, limits and colors", () => {
  const encode = (items) => JSON.stringify({ version: 1, items });
  assert.equal(parseBoard(encode(demo())).length, demo().length);
  for (const items of [
    [a, a],
    [a, arrow],
    [{ ...a, ink: "url(external)" }],
    [{ ...a, w: -2 }],
    [{ ...a, kind: "script" }],
  ])
    assert.throws(() => parseBoard(encode(items)));
});
