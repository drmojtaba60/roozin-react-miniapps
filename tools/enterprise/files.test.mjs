import test from "node:test";
import assert from "node:assert/strict";
import { percent, validateFile } from "../../libs/enterprise/ui/upload.ts";
import { limit, receipt } from "../../libs/enterprise/data/files.ts";
test("upload progress does not round to 100 before last byte", () => {
  assert.deepEqual(
    [0, 256, 1023, 1024, 1025].map((n) => percent(n, 1024)),
    [0, 25, 99, 100, 100],
  );
  assert.equal(percent(0, 0), 0);
});
test("upload rejects empty, oversized and unsafe names", () => {
  for (const [name, size] of [
    ["a", 0],
    ["a", limit + 1],
    ["../x", 1],
  ])
    assert.ok(validateFile({ name, size }, limit));
  assert.equal(validateFile({ name: "سلام.pdf", size: limit }, limit), "");
});
test("only matching server receipt completes upload", () => {
  const data = {
    id: crypto.randomUUID(),
    name: "سلام.pdf",
    size: 1024,
    created: new Date().toISOString(),
  };
  assert.deepEqual(receipt(data, data.id, data), data);
  for (const patch of [
    { id: crypto.randomUUID() },
    { size: 1023 },
    { name: "x" },
    { created: null },
  ])
    assert.throws(() => receipt({ ...data, ...patch }, data.id, data));
});
