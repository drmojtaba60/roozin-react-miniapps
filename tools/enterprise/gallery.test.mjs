import test from "node:test";
import assert from "node:assert/strict";
import {
  params,
  initial,
  mapGallery,
} from "../../libs/enterprise/data/gallery.ts";
test("gallery range includes the selected final day", () => {
  const p = params({ ...initial, from: "2026-04-04", until: "2026-04-04" });
  assert.equal(p.from, new Date(2026, 3, 4).getTime());
  assert.equal(p.until, new Date(2026, 3, 5).getTime());
});
test("gallery rejects malformed rows", () => {
  assert.throws(
    () => mapGallery({ items: [{ id: 1 }], categories: [], total: 1 }),
    { kind: "invalid" },
  );
});
