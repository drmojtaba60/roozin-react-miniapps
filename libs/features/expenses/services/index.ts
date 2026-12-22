import type { Item } from "../types";
// ارقام هر دو صفحه‌کلید فارسی و عربی را پیش از اعتبارسنجی به رقم لاتین تبدیل می‌کنیم.
export function parseAmount(raw: string) {
  const s = raw
    .trim()
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
  if (!/^(?:\d+|\d{1,3}(?:[,٬]\d{3})+)$/.test(s)) return 0;
  const n = Number(s.replace(/[,٬]/g, ""));
  return Number.isSafeInteger(n) ? n : 0;
}
/** مرز پایان باز است تا روز اول ماه بعد دوبار شمرده نشود. */
export function report(items: Item[], start: number, end: number) {
  const list = items
    .filter((i) => i.day >= start && i.day < end)
    .sort((a, b) => b.day - a.day);
  const totals = new Map<string, bigint>();
  let total = 0n;
  for (const i of list) {
    const n = BigInt(i.amount);
    total += n;
    totals.set(i.category, (totals.get(i.category) ?? 0n) + n);
  }
  return { list, totals, total };
}
