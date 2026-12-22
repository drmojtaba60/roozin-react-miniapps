import { isScheduled } from "../guards/isScheduled.ts";
import type { Task } from "../types";
/** با یک بار پیمایش، دسترسی به کارهای هر خانهٔ تقویم را مستقل از تعداد کل کارها می‌کنیم. */
export function groupByDay(items: Task[]) {
  const result = new Map<number, Task[]>();
  for (const task of items) {
    if (!isScheduled(task)) continue;
    const list = result.get(task.due);
    if (list) list.push(task);
    else result.set(task.due, [task]);
  }
  return result;
}
