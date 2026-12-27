import { z } from "zod";
export const days = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
export const groups = [
  "سینه",
  "پشت",
  "پا",
  "سرشانه",
  "بازو",
  "شکم",
  "تمام بدن",
];
export const exercises = [
  ["پرس سینه", "شنا", "فلای سینه"],
  ["قایقی", "لت", "بارفیکس"],
  ["اسکوات", "لانج", "ساق پا"],
  ["نشر جانب", "پرس سرشانه"],
  ["جلو بازو", "پشت بازو"],
  ["کرانچ", "کرانچ معکوس"],
  ["پروانه", "اسکوات با پرس"],
];
const move = z.object({
  id: z.string(),
  group: z.int().min(0).max(6),
  name: z.string().trim().min(1),
  sets: z.int().min(1).max(20),
  reps: z.int().min(1).max(200),
});
export type Move = z.infer<typeof move>;
export const schema = z.object({
  plan: z
    .array(
      z.object({
        time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        alert: z.boolean(),
        moves: z.array(move),
      }),
    )
    .length(7),
  done: z.record(z.string(), z.array(z.string())),
  system: z.boolean(),
});
export type Data = z.infer<typeof schema>;
export function sample(): Data {
  return {
    system: false,
    done: {},
    plan: [[0, 4], [2, 5], [], [1, 3], [6, 5], [2, 4], []].map((parts, i) => ({
      time: "18:00",
      alert: false,
      moves: parts.map((group, j) => ({
        id: i + "-" + j,
        name: exercises[group][0],
        group,
        sets: 3,
        reps: 10,
      })),
    })),
  };
}
export const weekday = (d: Date) => (d.getDay() + 1) % 7;
export function shift(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
const pad = (v: number) => String(v).padStart(2, "0");
export const key = (d: Date) =>
  d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
export function due(data: Data, now: Date) {
  const day = data.plan[weekday(now)];
  if (
    !day.alert ||
    !day.moves.some((m) => !data.done[key(now)]?.includes(m.id))
  )
    return null;
  return day.time === pad(now.getHours()) + ":" + pad(now.getMinutes())
    ? key(now) + "-" + day.time
    : null;
}
export function calendar(data: Data, now: Date) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Roozin//Fitness//FA",
  ];
  data.plan.forEach((day, i) => {
    if (!day.alert || !day.moves.length) return;
    let date = shift(now, (i - weekday(now) + 7) % 7);
    const [h, m] = day.time.split(":").map(Number);
    date.setHours(h, m);
    if (date <= now) date = shift(date, 7);
    lines.push(
      "BEGIN:VEVENT",
      "UID:fitness-" + i + "@roozin.local",
      "DTSTAMP:" + now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
      "DTSTART:" + key(date) + "T" + day.time.replace(":", "") + "00",
      "RRULE:FREQ=WEEKLY",
      "SUMMARY:تمرین ورزشی",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:وقت ورزش",
      "TRIGGER:PT0S",
      "END:VALARM",
      "END:VEVENT",
    );
  });
  return [...lines, "END:VCALENDAR", ""].join("\r\n");
}
