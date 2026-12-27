import { z } from "zod";
const task = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(80),
  owner: z.string().max(48),
  start: z.int().min(-100000).max(100000),
  days: z.int().min(1).max(365),
  progress: z.int().min(0).max(100),
  after: z.array(z.string()),
  milestone: z.boolean(),
});
export type Task = z.infer<typeof task>;
export const end = (t: Task) => t.start + t.days;
// Exclusive end lets adjacent tasks share a boundary.
export function schedule(tasks: Task[]): Task[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const active = new Set<string>(),
    done = new Map<string, Task>();
  function visit(id: string): Task {
    const cached = done.get(id);
    if (cached) return cached;
    const t = byId.get(id);
    if (!t || active.has(id)) throw Error("وابستگی نامعتبر یا حلقوی است.");
    active.add(id);
    const start = Math.max(t.start, ...t.after.map((p) => end(visit(p))));
    active.delete(id);
    const result = { ...t, start };
    done.set(id, result);
    return result;
  }
  return tasks.map((t) => visit(t.id));
}
export const project = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1).max(80),
    tasks: z.array(task).max(150),
  })
  .refine(({ tasks }) => {
    const byId = new Map(tasks.map((t) => [t.id, t]));
    return (
      byId.size === tasks.length &&
      tasks.every(
        (t) =>
          (!t.milestone || t.days === 1) &&
          new Set(t.after).size === t.after.length &&
          t.after.every((id) => {
            const p = byId.get(id);
            return p && end(p) <= t.start;
          }),
      )
    );
  });
export type Project = z.infer<typeof project>;
export function change(items: Task[], target: Task) {
  const list = items.some((t) => t.id === target.id)
    ? items.map((t) => (t.id === target.id ? target : t))
    : [...items, target];
  return schedule(list);
}
export function removeTask(items: Task[], id: string) {
  return items
    .filter((t) => t.id !== id)
    .map((t) => ({ ...t, after: t.after.filter((p) => p !== id) }));
}
export function shift(
  t: Task,
  delta: number,
  edge: "move" | "start" | "finish",
): Task {
  if (edge === "move" || t.milestone) return { ...t, start: t.start + delta };
  const days = Math.max(
    1,
    Math.min(365, t.days + (edge === "start" ? -delta : delta)),
  );
  return { ...t, days, start: edge === "start" ? end(t) - days : t.start };
}
export function metrics(tasks: Task[], today: number) {
  const total = tasks.reduce((sum, t) => sum + t.days, 0);
  return {
    progress: total
      ? Math.round(tasks.reduce((s, t) => s + t.progress * t.days, 0) / total)
      : 0,
    late: tasks.filter((t) => t.progress < 100 && end(t) <= today).length,
    complete: tasks.filter((t) => t.progress === 100).length,
  };
}
export function sample(today: number): Project {
  const rows: [string, string, number, number, number, string[]][] = [
    ["تحلیل نیازها", "سارا نوری", -6, 3, 100, []],
    ["طراحی تجربه کاربری", "نیما زند", -3, 4, 75, ["0"]],
    ["زیرساخت و API", "علی مهران", -3, 3, 60, ["0"]],
    ["توسعه رابط کاربری", "رها شریفی", 1, 5, 20, ["1", "2"]],
    ["آماده‌سازی محتوا", "مهسا کریمی", 2, 3, 30, ["1"]],
    ["آزمون نهایی", "سارا نوری", 6, 2, 0, ["3", "4"]],
    ["انتشار نسخه اول", "نیما زند", 8, 1, 0, ["5"]],
  ];
  return {
    id: "sample",
    title: "راه‌اندازی فروشگاه آنلاین",
    tasks: rows.map(([title, owner, offset, days, progress, after], i) => ({
      id: String(i),
      title,
      owner,
      start: today + offset,
      days,
      progress,
      after,
      milestone: i === 6,
    })),
  };
}
