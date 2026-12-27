import { z } from "zod";
export const labels = {
  text: "متن کوتاه",
  long: "متن بلند",
  email: "ایمیل",
  phone: "تلفن",
  number: "عدد",
  date: "تاریخ شمسی",
  select: "فهرست",
  radio: "تک‌انتخابی",
  check: "تأیید",
  rating: "امتیاز",
  heading: "عنوان بخش",
};
export type Kind = keyof typeof labels;
export const kinds = Object.keys(labels) as Kind[];
export const themes = [
  "#6945d8",
  "#087b71",
  "#285ccc",
  "#bc386b",
  "#a25514",
] as const;
const id = z
  .string()
  .regex(/^[a-zA-Z0-9-]{1,64}$/)
  .refine((v) => !(v in Object.prototype));
const field = z.object({
  id,
  kind: z.enum(kinds),
  label: z.string().trim().min(1).max(90),
  hint: z.string().max(200),
  required: z.boolean(),
  half: z.boolean(),
  choices: z.string().max(1000),
  when: z.object({ id, value: z.string() }).optional(),
});
export type Field = z.infer<typeof field>;
export const options = (f: Field) =>
  f.kind === "check"
    ? ["بله", "خیر"]
    : f.kind === "rating"
      ? ["1", "2", "3", "4", "5"]
      : ["select", "radio"].includes(f.kind)
        ? f.choices
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
export function dependencyOK(fields: Field[]) {
  return fields.every(
    (f, i) =>
      !f.when ||
      fields
        .slice(0, i)
        .some((p) => p.id === f.when?.id && options(p).includes(f.when.value)),
  );
}
export const schema = z
  .object({
    version: z.literal(1),
    id,
    title: z.string().trim().min(1).max(80),
    description: z.string().max(300),
    submit: z.string().trim().min(1).max(40),
    theme: z.enum(themes),
    fields: z.array(field).max(60),
  })
  .refine(
    (b) =>
      new Set(b.fields.map((f) => f.id)).size === b.fields.length &&
      dependencyOK(b.fields) &&
      b.fields.every((f) => {
        const opts = options(f);
        return (
          !["select", "radio"].includes(f.kind) ||
          (opts.length >= 2 &&
            opts.length <= 30 &&
            new Set(opts).size === opts.length)
        );
      }),
  );
export type Design = z.infer<typeof schema>;
export function make(kind: Kind, id: string): Field {
  return {
    id,
    kind,
    label: labels[kind],
    required: false,
    half: false,
    hint: "",
    choices: "گزینه اول\nگزینه دوم",
  };
}
export const sample: Design = {
  version: 1,
  id: "sample",
  title: "ثبت‌نام کارگاه طراحی محصول",
  description: "برای شرکت در کارگاه، اطلاعات زیر را تکمیل کنید.",
  submit: "ثبت درخواست",
  theme: themes[0],
  fields: [
    {
      ...make("text", "name"),
      label: "نام و نام خانوادگی",
      required: true,
      half: true,
      hint: "نام کامل شما",
    },
    {
      ...make("email", "mail"),
      required: true,
      half: true,
      hint: "name@example.com",
    },
    {
      ...make("radio", "type"),
      label: "شیوهٔ حضور",
      choices: "حضوری\nآنلاین",
      required: true,
    },
    {
      ...make("select", "city"),
      label: "شهر برگزاری",
      choices: "تهران\nاصفهان\nشیراز",
      when: { id: "type", value: "حضوری" },
      required: true,
    },
    { ...make("long", "note"), label: "انتظار شما از کارگاه چیست؟" },
    {
      ...make("check", "ok"),
      label: "قوانین کارگاه را می‌پذیرم",
      required: true,
    },
  ],
};
export function place(fields: Field[], item: Field, index: number) {
  const result = fields.filter((f) => f.id !== item.id);
  result.splice(Math.max(0, index), 0, item);
  return result;
}
export function discard(fields: Field[], key: string) {
  return fields
    .filter((f) => f.id !== key)
    .map((f) => (f.when?.id === key ? { ...f, when: undefined } : f));
}
export type Values = Record<string, string>;
export function evaluate(fields: Field[], values: Values) {
  const visible: Field[] = [],
    answers: Values = Object.create(null),
    errors: Values = Object.create(null);
  for (const f of fields) {
    if (f.when && answers[f.when.id] !== f.when.value) continue;
    visible.push(f);
    if (f.kind === "heading") continue;
    let value = values[f.id]?.trim() ?? "";
    if (f.kind === "check") value = value || "خیر";
    if (f.kind === "number" || f.kind === "phone")
      value = value.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
    answers[f.id] = value;
    if (f.required && (!value || (f.kind === "check" && value !== "بله")))
      errors[f.id] = "این فیلد ضروری است.";
    else if (value) {
      if (f.kind === "email" && !z.email().safeParse(value).success)
        errors[f.id] = "ایمیل معتبر وارد کنید.";
      if (f.kind === "phone" && !/^\+?\d{7,15}$/.test(value))
        errors[f.id] = "۷ تا ۱۵ رقم وارد کنید.";
      if (f.kind === "number" && !/^-?\d+(\.\d+)?$/.test(value))
        errors[f.id] = "عدد معتبر وارد کنید.";
      if (options(f).length && !options(f).includes(value))
        errors[f.id] = "گزینه معتبر انتخاب کنید.";
    }
  }
  return { visible, answers, errors };
}
