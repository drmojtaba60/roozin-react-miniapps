import type { Item } from "../types";
// یکسان‌سازی حروف عربی و فارسی برای جست‌وجوی متن‌های کپی‌شده از منابع مختلف
const normalize = (s: string) =>
  s.replaceAll("ي", "ی").replaceAll("ك", "ک").toLowerCase().trim();
export function search(items: Item[], q: string) {
  return items
    .filter((i) => normalize(i.title + " " + i.body).includes(normalize(q)))
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated,
    );
}
