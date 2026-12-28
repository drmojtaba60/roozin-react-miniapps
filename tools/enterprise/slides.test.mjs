import test from "node:test";
import assert from "node:assert/strict";
import { mapDeck, moveSlide } from "../../libs/enterprise/data/slides.ts";
test("slide ordering is immutable and respects boundaries", () => {
  const slides = [1, 2, 3];
  assert.deepEqual(moveSlide(slides, 0, 2), [2, 3, 1]);
  assert.deepEqual(moveSlide(slides, 0, -1), [1, 2, 3]);
  assert.deepEqual(slides, [1, 2, 3]);
});
test("validate deck timing, slide count and audience", () => {
  const slide = {
    title: "Hello",
    subtitle: "",
    imageId: 1,
    audience: "both",
    enabled: true,
  };
  const deck = { version: 1, seconds: 6, slides: [slide] };
  assert.deepEqual(mapDeck(deck), deck);
  for (const patch of [
    { seconds: 0 },
    { slides: Array(13).fill(slide) },
    { slides: [{ ...slide, audience: "admin" }] },
  ])
    assert.throws(() => mapDeck({ ...deck, ...patch }));
});
