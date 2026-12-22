import type { Item } from "../types";
/** تا پایان امروز فرصت ثبت وجود دارد، پس نبود علامت امروز زنجیرهٔ دیروز را قطع نمی‌کند. */
export function streak(item: Item, today: number) {
  const days = new Set(item.days);
  let d = days.has(today) ? today : today - 1;
  let count = 0;
  while (days.has(d--)) count++;
  return count;
}
export function toggle(item: Item, d: number) {
  return {
    ...item,
    days: item.days.includes(d)
      ? item.days.filter((x) => x !== d)
      : [...item.days, d],
  };
}
