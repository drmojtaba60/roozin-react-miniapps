import { useState, type ReactNode } from "react";
import type { z } from "zod";
type Errors<S extends z.ZodType> = Partial<Record<keyof z.input<S>, string>>;
/** پیش‌نویس کنترل‌شده را تغییر نمی‌دهیم. فقط خروجی تبدیل‌شدهٔ طرح‌واره به ذخیره‌ساز می‌رسد. */
export function ZodForm<S extends z.ZodType>({
  schema,
  draft,
  fields,
  onValid,
  children,
}: {
  schema: S;
  draft: z.input<S>;
  fields: readonly (keyof z.input<S> & string)[];
  onValid: (value: z.output<S>) => void;
  children: (errors: Errors<S>) => ReactNode;
}) {
  const [submitted, submit] = useState(false);
  const [touched, touch] = useState<ReadonlySet<string>>(new Set());
  const result = schema.safeParse(draft);
  const errors: Record<string, string> = Object.create(null);
  let summary = "";
  if (!result.success)
    for (const issue of result.error.issues) {
      const key = String(issue.path[0]);
      if (!fields.some((f) => f === key)) {
        if (submitted)
          summary =
            "بخشی از داده‌های رکورد نامعتبر است. فرم را دوباره باز کنید.";
        continue;
      }
      if (submitted || touched.has(key)) errors[key] ??= issue.message;
    }
  return (
    <form
      noValidate
      onBlur={(e) => {
        const key = e.target.getAttribute("name");
        if (key && fields.some((f) => f === key))
          touch((prev) => new Set(prev).add(key));
      }}
      onSubmit={(e) => {
        e.preventDefault();
        submit(true);
        if (result.success) {
          onValid(result.data);
          return;
        }
        // پس از رندر پیام خطا، روی اولین ورودی نامعتبر در ترتیب بصری فرم تمرکز می‌کنیم.
        const form = e.currentTarget;
        requestAnimationFrame(() => {
          const first = form.querySelector<HTMLElement>(
            '[aria-invalid="true"],[data-form-error]',
          );
          first?.focus();
        });
      }}
    >
      {summary && (
        <p role="alert" data-form-error tabIndex={-1}>
          {summary}
        </p>
      )}
      {children(errors as Errors<S>)}
    </form>
  );
}
