export type Position = { x: number; y: number; zoom: number };
export const start: Position = { x: 0, y: 0, zoom: 1 };
const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
export function crop(width: number, height: number, pos: Position) {
  const zoom = Math.min(5, Math.max(1, pos.zoom));
  const size = Math.min(width, height) / zoom;
  const x = clamp(pos.x, (width - size) / 2),
    y = clamp(pos.y, (height - size) / 2);
  return {
    x,
    y,
    zoom,
    size,
    left: (width - size) / 2 - x,
    top: (height - size) / 2 - y,
  };
}
