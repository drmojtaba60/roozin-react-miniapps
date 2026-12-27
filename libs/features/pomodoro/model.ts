import { z } from "zod";
const minutes = z.int().min(1).max(120);
export const schema = z.object({
  id: z.string(),
  phase: z.enum(["focus", "short", "long"]),
  task: z.string(),
  end: z.number().nullable(),
  remaining: z.number().positive(),
  round: z.int().min(0).max(3),
  settings: z.object({
    focus: minutes,
    short: minutes,
    long: minutes,
    goal: z.int().min(1).max(24),
  }),
  history: z.array(z.object({ at: z.number(), task: z.string(), minutes })),
  sound: z.boolean(),
});
export type TimerState = z.infer<typeof schema>;
export const initial: TimerState = {
  id: "timer",
  phase: "focus",
  end: null,
  remaining: 1500000,
  task: "",
  round: 0,
  settings: { focus: 25, short: 5, long: 15, goal: 4 },
  history: [],
  sound: false,
};
export function left(s: TimerState, now: number) {
  return s.end === null ? s.remaining : Math.max(0, s.end - now);
}
export function toggle(s: TimerState, now: number): TimerState {
  if (s.end === null) return { ...s, end: now + s.remaining };
  return left(s, now) === 0
    ? finish(s, now)
    : { ...s, end: null, remaining: left(s, now) };
}
export function reset(s: TimerState, phase = s.phase): TimerState {
  return { ...s, phase, end: null, remaining: s.settings[phase] * 60000 };
}
export function finish(s: TimerState, now: number): TimerState {
  if (s.end === null || now < s.end) return s;
  if (s.phase !== "focus") return reset(s, "focus");
  return reset(
    {
      ...s,
      round: (s.round + 1) % 4,
      history: [
        {
          task: s.task.trim() || "تمرکز آزاد",
          at: s.end,
          minutes: s.settings.focus,
        },
        ...s.history,
      ],
    },
    s.round === 3 ? "long" : "short",
  );
}
export function display(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
