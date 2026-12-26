import test from "node:test";
import assert from "node:assert/strict";
import { fitZoom } from "../ui/zoomModel.ts";
test("بازنشانی زوم تصویر را وسط می‌آورد", () =>
  assert.deepEqual(fitZoom(0.5, 100, -200, 300, 500), { zoom: 1, x: 0, y: 0 }));
test("محدودیت حرکت برای هر محور و سقف زوم", () => {
  assert.deepEqual(fitZoom(6, -900, 600, 200, 100), {
    zoom: 5,
    x: -400,
    y: 200,
  });
  assert.deepEqual(fitZoom(1.5, 20, -10, 200, 100), {
    zoom: 1.5,
    x: 20,
    y: -10,
  });
});
