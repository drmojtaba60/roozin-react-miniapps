export const ms = 86400000;
export const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone: "UTC",
    ...options,
  });
// برای محاسبات، رقم‌های لاتین می‌گیریم چون Number رقم‌های فارسی را به عدد تبدیل نمی‌کند.
// قالب‌بندهای نمایشی همچنان از رقم‌های پیش‌فرض زبان فارسی استفاده می‌کنند.
export const day = formatter({ day: "numeric", numberingSystem: "latn" });
export const number = (d: number) => Number(day.format(d * ms));
export const month = formatter({ month: "long", year: "numeric" });
export const full = formatter({
  weekday: "long",
  day: "numeric",
  month: "long",
});
export const first = (d: number) => d - number(d) + 1;

// از روز اول هر ماه جلالی، ۳۲ روز جلو می‌رویم تا حتماً در ماه بعد باشیم.
// با برگشت به ابتدای آن ماه، طول اسفند را هم خود تقویم Intl تعیین می‌کند.
export const next = (d: number) => first(first(d) + 32);

/** تاریخ محلی را بدون مؤلفهٔ ساعت به کلید مشترک دو فیچر تبدیل می‌کند. */
export function localDay(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / ms;
}
export function monthRange(d: number) {
  const start = first(d),
    end = next(d);
  return { start, end, offset: (new Date(start * ms).getUTCDay() + 1) % 7 };
}
export const dueLabel = formatter({
  year: "numeric",
  month: "long",
  day: "numeric",
});
