type Task = { done: boolean; due?: number };
type Meeting = { date: number; time: string };
/** هر کار دقیقاً در یک بخش نمودار حلقه‌ای قرار می‌گیرد. سررسید امروز هنوز معوق نیست. */
export function summarize(
  tasks: Task[],
  meetings: Meeting[],
  today: number,
  length: number,
) {
  const done = tasks.filter((t) => t.done).length;
  const open = tasks.filter((t) => !t.done);
  const late = open.filter((t) => t.due !== undefined && t.due < today).length;
  const days = Array.from({ length }, (_, i) => ({
    day: today + i,
    tasks: 0,
    meetings: 0,
  }));
  // با اندیس نسبی روز، عبور از مرز ماه و سال به تبدیل رشتهٔ تاریخ نیاز ندارد.
  for (const t of open)
    if (t.due !== undefined && days[t.due - today]) days[t.due - today].tasks++;
  for (const m of meetings)
    if (days[m.date - today]) days[m.date - today].meetings++;
  return { days, done, late, remaining: open.length - late };
}
export function expenseBreakdown(totals: ReadonlyMap<string, bigint>) {
  const sorted = [...totals]
    .filter(([, n]) => n > 0n)
    .sort((a, b) => (a[1] === b[1] ? 0 : a[1] > b[1] ? -1 : 1));
  if (sorted.length <= 4) return sorted;
  const rest = sorted.slice(4).reduce((sum, [, n]) => sum + n, 0n);
  return [...sorted.slice(0, 4), ["بقیهٔ دسته‌ها", rest] as [string, bigint]];
}
