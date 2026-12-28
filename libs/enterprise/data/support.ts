import { z } from "zod";
import { invalid, request } from "./http.ts";
const id = z.number().int().positive();
const faq = z.object({
  question: z.string().trim().min(1).max(180),
  answer: z.string().trim().min(1).max(1500),
  category: z.string().trim().min(1).max(40),
  visible: z.boolean(),
});
const page = z.object({
  version: id,
  phone: z.string().trim().max(32),
  email: z.string().trim().max(150),
  address: z.string().trim().max(240),
  hours: z.string().trim().max(120),
  items: faq.array().max(80),
});
const message = z.object({
  id,
  version: id,
  author: z.string(),
  subject: z.string(),
  body: z.string(),
  created: id,
  reply: z.string().nullable(),
});
export type Page = z.infer<typeof page>;
export type Faq = z.infer<typeof faq>;
export type Message = z.infer<typeof message>;
export function mapSupport(data: unknown, admin: boolean) {
  const parsed = page.safeParse(data);
  if (!parsed.success || (!admin && parsed.data.items.some((i) => !i.visible)))
    return invalid();
  return parsed.data;
}
function clean(s: string) {
  return s
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s\u200c]/g, "");
}
export function matches(items: Faq[], query: string, category: string) {
  const q = clean(query);
  return items.filter(
    (item) =>
      (!category || item.category === category) &&
      [item.question, item.answer, item.category].some((s) =>
        clean(s).includes(q),
      ),
  );
}
function ok(_: unknown, status: number) {
  if (status !== 204) invalid();
}
export async function read(admin: boolean, signal: AbortSignal) {
  return await request(
    { url: admin ? "admin/support" : "support", signal },
    (data) => mapSupport(data, admin),
  );
}
export async function save(config: Page) {
  await request(
    { method: "PUT", url: "admin/support", data: mapSupport(config, true) },
    ok,
  );
}
export async function inbox(admin: boolean, signal: AbortSignal) {
  return await request(
    { url: (admin ? "admin" : "customer") + "/support/messages", signal },
    (v) => message.array().safeParse(v).data ?? invalid(),
  );
}
export async function send(subject: string, body: string) {
  return await request(
    {
      method: "POST",
      url: "customer/support/messages",
      data: { subject, body },
    },
    (v) => id.safeParse(v).data ?? invalid(),
  );
}
export async function answer(m: Message, reply: string) {
  await request(
    {
      method: "PUT",
      url: "admin/support/messages/" + m.id,
      data: { reply, version: m.version },
    },
    ok,
  );
}
export async function remove(m: Message) {
  await request(
    {
      method: "DELETE",
      url: "admin/support/messages/" + m.id,
      params: { version: m.version },
    },
    ok,
  );
}
