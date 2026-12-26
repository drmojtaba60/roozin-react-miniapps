export function fitZoom(
  scale: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const zoom = Math.max(1, Math.min(5, scale));
  const limit = (v: number, size: number) =>
    Math.min((size * (zoom - 1)) / 2, Math.max((-size * (zoom - 1)) / 2, v)) ||
    0;
  return { zoom, x: limit(x, width), y: limit(y, height) };
}
