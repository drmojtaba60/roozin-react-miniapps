import type { Task } from "../types";
/** روز صفر هم یک تاریخ معتبر است و نباید با مقدار خالی اشتباه گرفته شود. */
export function isScheduled(t: Task): t is Task & { due: number } {
  return t.due !== undefined;
}
