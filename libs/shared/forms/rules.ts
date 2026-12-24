import { z } from "zod";
/** فاصله‌های اطراف عنوان هنگام ذخیره حذف می‌شوند. نیم‌فاصلهٔ داخل کلمات فارسی حفظ می‌شود. */
export const requiredText = (message: string) =>
  z
    .string({ error: message })
    .trim()
    .refine((s) => /[^\s\p{Cf}]/u.test(s), message);
export const recordId = requiredText("شناسهٔ رکورد موجود نیست.");
export const dayKey = z
  .number()
  .refine(
    (d) => Number.isSafeInteger(d) && Math.abs(d) <= 100_000_000,
    "تاریخ انتخاب‌شده معتبر نیست.",
  );
export const clockTime = z
  .string()
  .regex(
    /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    "ساعت معتبر از ۰۰:۰۰ تا ۲۳:۵۹ وارد کنید.",
  );
