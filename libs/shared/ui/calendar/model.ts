import { ms, monthRange } from "../../dates.ts";
export type CalendarSystem = "persian" | "gregory";
/** کلید روز در هر دو تقویم ثابت است. محاسبهٔ مرز ماه فقط در لایهٔ نمایش تفاوت دارد. */
export function rangeFor(day: number, system: CalendarSystem) {
  if (system === "persian") return monthRange(day);
  const first = (d: number) => d - new Date(d * ms).getUTCDate() + 1;
  const start = first(day);
  return {
    start,
    end: first(start + 32),
    offset: (new Date(start * ms).getUTCDay() + 1) % 7,
  };
}
export const formatDay = (
  system: CalendarSystem,
  options: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat("fa-IR", {
    calendar: system,
    timeZone: "UTC",
    ...options,
  });
