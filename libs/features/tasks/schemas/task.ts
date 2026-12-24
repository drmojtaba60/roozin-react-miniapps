import { z } from "zod";
import { requiredText, recordId, dayKey } from "../../../shared/forms/rules.ts";
import { priorities } from "../constants/index.ts";
/** رکوردهای قدیمی بدون اولویت و سررسید همچنان معتبر هستند. */
export const taskSchema = z.object({
  id: recordId,
  title: requiredText("عنوان کار را وارد کنید."),
  done: z.boolean(),
  priority: z
    .int()
    .min(0)
    .max(priorities.length - 1)
    .optional(),
  due: dayKey.optional(),
  category: z.string().trim().optional(),
  note: z.string().trim().optional(),
});
