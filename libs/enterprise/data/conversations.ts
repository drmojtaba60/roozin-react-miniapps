import { z } from "zod";
import { request, invalid } from "./http.ts";
export type Role = "admin" | "customer";
const exchange = z.object({
  id: z.int(),
  memberId: z.int(),
  name: z.string(),
  thread: z.uuid(),
  asked: z.int(),
  prompt: z.string(),
  model: z.string(),
  answer: z.string().nullable(),
  finished: z.int().nullable(),
  status: z.enum([
    "ok",
    "failed",
    "pending",
    "timeout",
    "cancelled",
    "interrupted",
  ]),
});
export type Exchange = z.infer<typeof exchange>;
const page = z.object({
  items: z.array(exchange),
  total: z.int().nonnegative(),
});
const info = z.object({ ready: z.boolean(), model: z.string() });
export const modelStatus = (role: Role, signal: AbortSignal) =>
  request(
    { url: role + "/chat/status", signal },
    (d) => info.safeParse(d).data ?? invalid(),
  );
export const sendMessage = (
  role: Role,
  thread: string,
  prompt: string,
  signal: AbortSignal,
) =>
  request(
    {
      url: role + "/chat/send",
      method: "POST",
      data: { thread, prompt },
      timeout: 70000,
      signal,
    },
    (d) => exchange.safeParse(d).data ?? invalid(),
  );
export function history(
  role: Role,
  audit: boolean,
  data: {
    page: number;
    thread?: string;
    user?: string;
    prompt?: string;
    answer?: string;
    from?: number;
    until?: number;
  },
  signal: AbortSignal,
) {
  return request(
    {
      url: role + "/chat/" + (audit ? "audit" : "history"),
      method: "POST",
      data,
      signal,
    },
    (d) => page.safeParse(d).data ?? invalid(),
  );
}
export function localDay(date: string, next = false) {
  if (!date) return undefined;
  const start = new Date(date + "T00:00:00");
  if (next) start.setDate(start.getDate() + 1);
  return start.getTime();
}
