import test from "node:test";
import assert from "node:assert/strict";
import {
  checkFile,
  uploadPool,
  swipe,
  zoomLevel,
  clamp,
} from "../../libs/enterprise/features/gallery/media.ts";
test("three parallel slots process each image once", async () => {
  let active = 0,
    peak = 0;
  const done = [];
  await uploadPool(
    [1, 2, 3, 4, 5],
    async (n) => {
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setImmediate(resolve));
      done.push(n);
      active--;
    },
    new AbortController().signal,
  );
  assert.equal(peak, 3);
  assert.deepEqual(done.sort(), [1, 2, 3, 4, 5]);
});
test("abort stops queued work", async () => {
  const c = new AbortController();
  let calls = 0;
  await uploadPool(
    [1, 2, 3, 4],
    async () => {
      calls++;
      c.abort();
    },
    c.signal,
  );
  assert.equal(calls, 1);
});
test("invalid files are not sent", () => {
  assert.ok(checkFile({ type: "image/png", size: 2097153 }));
  assert.ok(checkFile({ type: "image/svg+xml", size: 100 }));
  assert.equal(checkFile({ type: "image/webp", size: 2097152 }), "");
});
test("RTL swipe ignores jitter and diagonal or vertical movement", () => {
  assert.equal(swipe(80, 10), 1);
  assert.equal(swipe(-65, 8), -1);
  assert.equal(swipe(20, 0), 0);
  assert.equal(swipe(70, 80), 0);
});
test("pinch scale and pan stay in bounds", () => {
  assert.equal(zoomLevel(0.5), 1);
  assert.equal(zoomLevel(6), 5);
  assert.equal(clamp(-95, 32), -32);
});
