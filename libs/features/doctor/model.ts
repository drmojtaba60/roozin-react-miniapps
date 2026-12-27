export const times = [
  "09:00",
  "09:30",
  "10:00",
  "11:30",
  "14:00",
  "15:30",
  "16:00",
  "17:30",
];
export function slots(
  id: number,
  day: number,
  bookings: readonly { day: number; time: string }[],
) {
  return times.filter(
    (time, i) =>
      (id + day + i) % 4 !== 0 &&
      !bookings.some((b) => b.day === day && b.time === time),
  );
}
export function normalize(q: string) {
  return q.replaceAll("ي", "ی").replaceAll("ك", "ک").replace(/[\s‌]/g, "");
}
