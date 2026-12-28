import test from "node:test";
import assert from "node:assert/strict";
import { mapCommunity } from "../../libs/enterprise/data/community.ts";
const item = {
  id: 1,
  version: 1,
  author: "A",
  stars: 4,
  body: "test",
  state: "published",
};
const chapter = { title: "story", body: "about", theme: "sea", visible: true };
const data = { reviews: [item], about: { version: 1, chapters: [chapter] } };
test("private chapters and pending reviews never render on the public homepage", () => {
  assert.deepEqual(mapCommunity(data), data);
  for (const v of [
    { ...data, reviews: [{ ...item, state: "pending" }] },
    {
      ...data,
      about: { version: 2, chapters: [{ ...chapter, visible: false }] },
    },
  ]) {
    assert.throws(() => mapCommunity(v));
    assert.deepEqual(mapCommunity(v, true), v);
  }
});
test("rating must be within one to five stars", () => {
  for (const stars of [0, 6, 2.5])
    assert.throws(() =>
      mapCommunity({ ...data, reviews: [{ ...item, stars }] }),
    );
});
