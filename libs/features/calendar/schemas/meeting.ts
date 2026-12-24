import { z } from "zod";
import {
  requiredText,
  recordId,
  dayKey,
  clockTime,
} from "../../../shared/forms/rules.ts";
import { colors } from "../constants/index.ts";
export const meetingSchema = z.object({
  id: recordId,
  title: requiredText("پیام ملاقات را وارد کنید."),
  time: clockTime,
  date: dayKey,
  note: z.string(),
  color: z
    .int()
    .min(0)
    .max(colors.length - 1),
});
