import type { Task } from "../types";
/** مقدارهای پیش‌فرض فقط در پیش‌نویس اعمال می‌شوند تا باز کردن فرم باعث نوشتن در پایگاه داده نشود. */
export function draft(task: Task) {
  return { priority: 1, category: "", note: "", ...task };
}
