export function slideIndex(position: number, count: number, loop: boolean) {
  if (count < 1) return -1;
  const n = Number.isFinite(position) ? Math.trunc(position) : 0;
  return loop
    ? ((n % count) + count) % count
    : Math.max(0, Math.min(n, count - 1));
}

// فقط تصویر جاری و همسایه‌ها در نمای اصلی نصب می‌شوند.
export function slideWindow(position: number, count: number, loop: boolean) {
  if (!count) return [];
  return (count === 1 ? [0] : [-1, 0, 1])
    .filter(
      (offset) => loop || (position + offset >= 0 && position + offset < count),
    )
    .map((offset) => ({
      offset,
      index: slideIndex(position + offset, count, loop),
    }));
}

export function swipeStep(dx: number, dy: number, width: number, rtl: boolean) {
  if (
    Math.abs(dx) <= Math.abs(dy) ||
    Math.abs(dx) < Math.max(24, Math.min(80, width * 0.14))
  )
    return 0;
  return Math.sign(dx) * (rtl ? 1 : -1);
}
