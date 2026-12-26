export const pictures = [
  "dallas-creek-square",
  "woman-splashing-water",
  "flower-meadow-square",
  "parthenon-square",
  "coral-square",
  "marshland-birds-square",
  "typewriter",
  "vash-gon-square",
  "akaka-falls-state-park-flora",
];
export const people = [
  ["رها مرادی", "raha.frames", 5],
  ["کیان راد", "kian.studio", 11],
  ["آوا نوری", "ava.bloom", 47],
  ["آراد مهر", "arad.arch", 12],
  ["نازنین پارسا", "naz.travel", 44],
  ["سام نیک", "sam.wild", 15],
  ["شما", "my.views", 0],
] as const;
export const me = people.length - 1;
export function matches(author: number, text: string, q: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replaceAll("ي", "ی")
      .replaceAll("ك", "ک")
      .replaceAll("‌", "")
      .trim();
  return normalize(
    people[author][0] + " " + people[author][1] + " " + text,
  ).includes(normalize(q));
}
export function step(index: number, delta: number, count: number) {
  const n = index + delta;
  return n >= 0 && n < count ? n : null;
}
