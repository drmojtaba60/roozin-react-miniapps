import { z } from "zod";
import { requiredText, recordId, dayKey } from "../../../shared/forms/rules.ts";
export const habitSchema = z.object({
  id: recordId,
  title: requiredText("نام عادت را وارد کنید."),
  days: z.array(dayKey),
});
