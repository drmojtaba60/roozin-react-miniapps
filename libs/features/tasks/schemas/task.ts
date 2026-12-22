import type { Task } from "../types";
import { priorities } from "../constants";
/** برای مدل قدیمی، نبود اولویت معتبر است. روز سررسید باید یک روز کامل باشد. */
export function validTask(t: Task) {
  return (
    !!t.title.trim() &&
    (t.priority === undefined ||
      (Number.isInteger(t.priority) && priorities[t.priority] !== undefined)) &&
    (t.due === undefined || Number.isSafeInteger(t.due))
  );
}
