import { z } from "zod";
import { requiredText, recordId, dayKey } from "../../../shared/forms/rules.ts";
import { parseAmount } from "../services/index.ts";
/** مبلغ در ورودی رشته است، ولی مقدار ذخیره‌شده همیشه عدد صحیح و بر حسب تومان است. */
export const expenseSchema = z.object({
  id: recordId,
  title: requiredText("عنوان هزینه را وارد کنید."),
  day: dayKey,
  category: z
    .string()
    .trim()
    .transform((s) => s || "سایر"),
  amount: requiredText("مبلغ را وارد کنید.")
    .transform(parseAmount)
    .pipe(z.int().positive("مبلغ باید عدد صحیح مثبت با جداکنندهٔ معتبر باشد.")),
});

export const storedExpenseSchema = expenseSchema.extend({
  amount: z.int().positive(),
});
