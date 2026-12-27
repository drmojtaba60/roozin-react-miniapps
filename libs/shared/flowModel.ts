import { z } from "zod";
const step = z.object({
  name: z.string().trim().min(1),
  owner: z.string().trim().min(1),
  kind: z.enum(["task", "review"]),
  back: z.boolean(),
});
export type Step = z.infer<typeof step>;
export const actions = [
  "شروع",
  "تکمیل",
  "تأیید",
  "رد",
  "توقف",
  "ادامه",
  "لغو",
] as const;
type Action = (typeof actions)[number];
const run = z.object({
  id: z.string(),
  title: z.string(),
  version: z.int(),
  steps: z.array(step).min(1),
  index: z.int().nonnegative(),
  status: z.enum(["فعال", "متوقف", "تکمیل", "رد شده", "لغو شده"]),
  log: z.array(
    z.object({
      at: z.number(),
      name: z.string(),
      action: z.enum(actions),
      note: z.string(),
    }),
  ),
});
export type Run = z.infer<typeof run>;
export const schema = z
  .object({
    id: z.string(),
    name: z.string().trim().min(1),
    version: z.int().nonnegative(),
    state: z.enum(["پیش‌نویس", "منتشر شده", "بایگانی"]),
    steps: z.array(step).min(1),
    runs: z.array(run),
  })
  .refine((f) => f.runs.every((r) => r.index < r.steps.length));
export type Flow = z.infer<typeof schema>;
export function start(flow: Flow, title: string): Run {
  if (flow.state !== "منتشر شده" || !title.trim()) throw Error("اجرای نامعتبر");
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    version: flow.version,
    steps: structuredClone(flow.steps),
    index: 0,
    status: "فعال",
    log: [{ at: Date.now(), name: flow.name, action: "شروع", note: "" }],
  };
}
export function choices(r: Run): Action[] {
  if (r.status === "متوقف") return ["ادامه", "لغو"];
  if (r.status !== "فعال") return [];
  return r.steps[r.index].kind === "review"
    ? ["تأیید", "رد", "توقف", "لغو"]
    : ["تکمیل", "توقف", "لغو"];
}
export function transition(r: Run, action: Action, note = ""): Run {
  if (!choices(r).includes(action)) throw Error("عملیات نامعتبر");
  const s = r.steps[r.index];
  let { index, status } = r;
  if (action === "لغو") status = "لغو شده";
  else if (action === "توقف") status = "متوقف";
  else if (action === "ادامه") status = "فعال";
  else if (action === "رد") {
    if (s.back && index > 0) index--;
    else status = "رد شده";
  } else if (index === r.steps.length - 1) status = "تکمیل";
  else index++;
  return {
    ...r,
    index,
    status,
    log: [
      ...r.log,
      { at: Date.now(), name: s.name, action, note: note.trim() },
    ],
  };
}
export function template(
  name: string,
  id = crypto.randomUUID() as string,
): Flow {
  return {
    id,
    name,
    version: 0,
    state: "پیش‌نویس",
    runs: [],
    steps: [
      {
        name: "ثبت درخواست",
        owner: "درخواست‌کننده",
        kind: "task",
        back: false,
      },
      { name: "بررسی و تأیید", owner: "مدیر واحد", kind: "review", back: true },
      { name: "انجام درخواست", owner: "تیم اجرا", kind: "task", back: false },
    ],
  };
}
