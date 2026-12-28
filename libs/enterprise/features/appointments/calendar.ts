export type System = "persian" | "gregory";
const dayMs = 86400000;
export const iso = (n: number) =>
  new Date(n * dayMs).toISOString().slice(0, 10);
export const ordinal = (s: string) => Date.parse(s + "T00:00:00Z") / dayMs;
export function today() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs;
}
export const fa = (n: number) => n.toLocaleString("fa", { useGrouping: false });
const persian = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "UTC",
  day: "numeric",
  month: "numeric",
  year: "numeric",
});
export const names = {
  persian:
    "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split(
      " ",
    ),
  gregory:
    "ژانویه فوریه مارس آوریل مه ژوئن ژوئیه اوت سپتامبر اکتبر نوامبر دسامبر".split(
      " ",
    ),
};
export function parts(n: number, system: System) {
  const d = new Date(n * dayMs);
  if (system === "gregory")
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
    };
  const values = Object.fromEntries(
    persian.formatToParts(d).map((p) => [p.type, Number(p.value)]),
  );
  return { year: values.year, month: values.month, day: values.day };
}
export function month(n: number, system: System) {
  const { year, month: m, day } = parts(n, system);
  const first = n - day + 1;
  const until = first + 32 - parts(first + 31, system).day;
  const begin = first - ((new Date(first * dayMs).getUTCDay() + 1) % 7);
  const length = Math.ceil((until - begin) / 7) * 7;
  return {
    year,
    m,
    first,
    until,
    begin,
    length,
    days: Array.from({ length }, (_, i) => begin + i),
  };
}
export function jump(n: number, offset: number, system: System) {
  const day = parts(n, system).day;
  let { first, until } = month(n, system);
  for (let i = 0; i < Math.abs(offset); i++) {
    const next = month(offset > 0 ? until : first - 1, system);
    first = next.first;
    until = next.until;
  }
  return Math.min(first + day - 1, until - 1);
}
export function label(n: number, system: System) {
  const { day, month, year } = parts(n, system);
  return fa(day) + " " + names[system][month - 1] + " " + fa(year);
}
export const clock = (minutes: number) =>
  String(Math.floor(minutes / 60)).padStart(2, "0") +
  ":" +
  String(minutes % 60).padStart(2, "0");
export function minutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
