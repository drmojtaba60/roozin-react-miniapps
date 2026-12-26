import type { Task } from "../types";
/** پیش‌فرض‌های مشترک فرم و مهاجرت نسخهٔ صفر، بدون تغییر رکورد ورودی. */
export function draft(task: Task) {
  return { priority: 1, category: "", note: "", ...task };
}
