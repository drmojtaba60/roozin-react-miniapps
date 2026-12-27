import { z } from "zod";
export const stages = [
  "سرنخ جدید",
  "مذاکره",
  "پیشنهاد قیمت",
  "فروش موفق",
  "از دست رفته",
] as const;
export const contact = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(70),
  company: z.string().trim().max(70),
  phone: z.string().regex(/^\+?\d{7,15}$/),
  email: z.union([z.literal(""), z.email()]),
  deal: z.string().trim().max(90),
  amount: z.int().min(0).max(999999999999),
  stage: z.enum(stages),
  due: z.int().min(-100000).max(100000).optional(),
  log: z.array(
    z.object({ at: z.int().nonnegative(), text: z.string().max(1500) }),
  ),
});
export type Contact = z.infer<typeof contact>;
export type Stage = Contact["stage"];
export const digits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
export const normalize = (s: string) =>
  digits(s)
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase()
    .replace(/[\s\u200c-]/g, "");
export const phoneKey = (s: string) =>
  normalize(s).replace(/^(\+98|0098)/, "0");
export function matches(c: Contact, q: string) {
  return [c.name, c.company, c.deal, c.email, c.phone, phoneKey(c.phone)].some(
    (s) => normalize(s).includes(normalize(q)),
  );
}
export function summary(items: Contact[], today: number) {
  const won = items.filter((c) => c.stage === stages[3]);
  const lost = items.filter((c) => c.stage === stages[4]);
  const total = (rows: Contact[]) => rows.reduce((s, c) => s + c.amount, 0);
  return {
    open: total(items.filter((c) => stages.indexOf(c.stage) < 3)),
    sales: total(won),
    rate: won.length
      ? Math.round((100 * won.length) / (won.length + lost.length))
      : 0,
    due: items.filter((c) => c.due !== undefined && c.due <= today).length,
  };
}
export function record(c: Contact, text: string, at = Date.now()): Contact {
  return { ...c, log: [{ text, at }, ...c.log] };
}
export function transition(c: Contact, stage: Stage): Contact {
  return c.stage === stage
    ? c
    : record({ ...c, stage }, c.stage + " ← " + stage);
}
export function examples(day: number): Contact[] {
  const data: [string, string, string, number, number, number?][] = [
    ["سارا نوری", "استودیو آبان", "طراحی فروشگاه", 32, 0, 0],
    ["علی مهران", "داده‌پردازان", "پشتیبانی سالانه", 18, 0, 3],
    ["مهسا کریمی", "رنگین چاپ", "اتوماسیون سفارش", 45, 1, -1],
    ["رضا پارسا", "گروه سپهر", "نسخه سازمانی", 78, 1, 2],
    ["لیلا حیدری", "خانه سبز", "اپلیکیشن موبایل", 56, 2, 0],
    ["نیما زند", "نشر نارون", "اشتراک تیمی", 24, 3],
    ["رها شریفی", "آوای نو", "راه‌اندازی وب‌سایت", 39, 3],
    ["امیر راد", "مهتاب", "مشاوره فروش", 12, 4],
  ];
  return data.map(([name, company, deal, value, index, offset], i) =>
    contact.parse({
      id: "demo" + i,
      name,
      company,
      deal,
      phone: "0900000000" + i,
      email: "demo" + i + "@example.com",
      amount: value * 1000000,
      stage: stages[index],
      due: offset === undefined ? undefined : day + offset,
      log: [
        {
          text: "ثبت درخواست برای " + deal,
          at: Date.now() - 86400000 * (i + 1),
        },
      ],
    }),
  );
}
