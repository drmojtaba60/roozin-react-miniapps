export async function uploadPool<T>(
  rows: T[],
  send: (item: T) => Promise<void>,
  signal: AbortSignal,
) {
  let cursor = 0;
  async function worker() {
    while (!signal.aborted && cursor < rows.length) {
      const row = rows[cursor++];
      await send(row);
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, rows.length) }, worker));
}
export function checkFile(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "نوع فایل پشتیبانی نمی‌شود";
  if (!file.size || file.size > 2 * 1024 * 1024)
    return "فایل خالی یا بزرگ‌تر از ۲ مگابایت است";
  return "";
}
export const clamp = (n: number, limit: number) =>
  Math.max(-limit, Math.min(limit, n));
export const zoomLevel = (s: number) => Math.max(1, Math.min(5, s));
export function swipe(dx: number, dy: number) {
  return Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4
    ? Math.sign(dx)
    : 0;
}
