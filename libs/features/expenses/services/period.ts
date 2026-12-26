import { monthRange, ms } from "../../../shared/dates.ts";
import type { Item } from "../types";
import { report } from "./index.ts";

export type Period = "day" | "week" | "month";
export function interval(day: number, period: Period) {
  if (period === "month") {
    const { start, end } = monthRange(day);
    return { start, end };
  }
  const start =
    period === "week" ? day - ((new Date(day * ms).getUTCDay() + 1) % 7) : day;
  return { start, end: start + (period === "week" ? 7 : 1) };
}
export function expenseReport(items: Item[], day: number, period: Period) {
  const current = interval(day, period);
  const buckets = [current];
  while (buckets.length < (period === "day" ? 7 : 6))
    buckets.unshift(interval(buckets[0].start - 1, period));
  const snapshot = report(items, current.start, current.end);
  const trend = buckets.map((b) => ({ ...b, total: 0n }));
  for (const item of items) {
    if (item.day < trend[0].start || item.day >= current.end) continue;
    const bucket = trend.find((b) => item.day < b.end);
    if (bucket) bucket.total += BigInt(item.amount);
  }
  const previous = trend[trend.length - 2].total;
  const categories = [...snapshot.totals].sort((a, b) =>
    a[1] === b[1] ? 0 : a[1] > b[1] ? -1 : 1,
  );
  return { ...current, ...snapshot, trend, previous, categories };
}
