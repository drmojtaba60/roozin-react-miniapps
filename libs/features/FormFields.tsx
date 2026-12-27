import { useState } from "react";
import { Star, CheckCircle2 } from "lucide-react";
import { DuePicker } from "../shared/DuePicker";
import { dueLabel, ms } from "../shared/dates";
import {
  evaluate,
  options,
  labels,
  themes,
  type Design,
  type Field,
  type Values,
} from "../shared/forms/builder";
export function Control({
  f,
  value = "",
  set = () => {},
  error,
}: {
  f: Field;
  value?: string;
  set?: (s: string) => void;
  error?: string;
}) {
  const props = {
    value,
    onChange: (e: { target: { value: string } }) => set(e.target.value),
    "aria-label": f.label,
    placeholder: f.hint,
    "aria-invalid": !!error,
    "aria-required": f.required,
  };
  if (f.kind === "heading") return <h2>{f.label}</h2>;
  const label = (
    <span>
      {f.label}
      {f.required && <span className="text-rose-500"> *</span>}
    </span>
  );
  return (
    <div className="fbField">
      {f.kind !== "check" && label}
      {f.kind === "long" ? (
        <textarea {...props} rows={3} />
      ) : f.kind === "check" ? (
        <label>
          <input
            type="checkbox"
            checked={value === "بله"}
            onChange={(e) => set(e.target.checked ? "بله" : "خیر")}
          />
          {label}
        </label>
      ) : f.kind === "date" ? (
        <DuePicker
          label=""
          value={value ? Number(value) : undefined}
          onChange={(d) => set(d === undefined ? "" : String(d))}
        />
      ) : f.kind === "select" ? (
        <select {...props}>
          <option value="">{f.hint || "انتخاب کنید"}</option>
          {options(f).map((o, i) => (
            <option key={i}>{o}</option>
          ))}
        </select>
      ) : f.kind === "radio" ? (
        <div
          className="flex flex-wrap gap-4"
          role="radiogroup"
          aria-label={f.label}
        >
          {options(f).map((o, i) => (
            <label key={i}>
              <input
                type="radio"
                name={f.id}
                checked={value === o}
                onChange={() => set(o)}
              />
              {o}
            </label>
          ))}
        </div>
      ) : f.kind === "rating" ? (
        <div className="flex">
          {options(f).map((v) => (
            <button
              type="button"
              aria-label={v + " از ۵"}
              aria-pressed={v === value}
              key={v}
              onClick={() => set(value === v ? "" : v)}
            >
              <Star fill={Number(v) <= Number(value) ? "#ecab20" : "none"} />
            </button>
          ))}
        </div>
      ) : (
        <input
          {...props}
          type={
            f.kind === "phone" ? "tel" : f.kind === "email" ? "email" : "text"
          }
          inputMode={f.kind === "number" ? "decimal" : undefined}
          dir="auto"
        />
      )}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
export function Preview({ b }: { b: Design }) {
  const [answers, set] = useState<Values>({}),
    [submitted, submit] = useState(false),
    [done, finish] = useState(false);
  const result = evaluate(b.fields, answers);
  return (
    <form
      className="fbSheet fbPreview"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(true);
        finish(!Object.keys(result.errors).length);
      }}
    >
      <h2>{b.title}</h2>
      <p>{b.description}</p>
      {done ? (
        <div className="grid gap-3">
          <strong className="flex gap-2">
            <CheckCircle2 />
            آزمون فرم موفق بود. پاسخ‌ها ذخیره نشدند.
          </strong>
          {result.visible
            .filter((f) => f.kind !== "heading")
            .map((f) => (
              <div key={f.id}>
                {f.label} ·{" "}
                {f.kind === "date" && result.answers[f.id]
                  ? dueLabel.format(Number(result.answers[f.id]) * ms)
                  : result.answers[f.id] || "—"}
              </div>
            ))}
          <button
            type="button"
            onClick={() => {
              submit(false);
              finish(false);
              set({});
            }}
          >
            آزمون دوباره
          </button>
        </div>
      ) : (
        <>
          <div className="fbRows">
            {result.visible.map((f) => (
              <div key={f.id} className={f.half ? "" : "fbFull"}>
                <Control
                  f={f}
                  value={answers[f.id]}
                  set={(v) => set({ ...answers, [f.id]: v })}
                  error={submitted ? result.errors[f.id] : undefined}
                />
              </div>
            ))}
          </div>
          <button className="fbMain">{b.submit}</button>
          <small>پیش‌نمایش آزمایشی · پاسخ‌ها ارسال یا ذخیره نمی‌شوند.</small>
        </>
      )}
    </form>
  );
}
export function Inspector({
  b,
  f,
  update,
}: {
  b: Design;
  f?: Field;
  update: (d: Design) => void;
}) {
  function edit(p: Partial<Field>) {
    update({
      ...b,
      fields: b.fields.map((a) => (a.id === f?.id ? { ...a, ...p } : a)),
    });
  }
  const sources = f
    ? b.fields.slice(0, b.fields.indexOf(f)).filter((a) => options(a).length)
    : [];
  const source = sources.find((a) => a.id === f?.when?.id);
  return (
    <div className="fbPanel fbSettings">
      <strong>{f ? "تنظیمات " + labels[f.kind] : "تنظیمات فرم"}</strong>
      {f ? (
        <>
          <label>
            عنوان فیلد
            <input
              value={f.label}
              maxLength={90}
              onChange={(e) => edit({ label: e.target.value })}
            />
          </label>
          {["text", "number", "long", "email", "phone", "select"].includes(
            f.kind,
          ) && (
            <label>
              متن راهنما
              <input
                maxLength={200}
                value={f.hint}
                onChange={(e) => edit({ hint: e.target.value })}
              />
            </label>
          )}
          {["select", "radio"].includes(f.kind) && (
            <label>
              گزینه‌ها · هر مورد یک خط
              <textarea
                rows={5}
                value={f.choices}
                maxLength={1000}
                onChange={(e) => edit({ choices: e.target.value })}
              />
            </label>
          )}
          {f.kind !== "heading" && (
            <label>
              <input
                type="checkbox"
                checked={f.required}
                onChange={(e) => edit({ required: e.target.checked })}
              />
              پاسخ اجباری
            </label>
          )}
          <label>
            <input
              type="checkbox"
              checked={f.half}
              onChange={(e) => edit({ half: e.target.checked })}
            />
            نصف عرض فرم
          </label>
          <label>
            نمایش شرطی
            <select
              value={f.when?.id ?? ""}
              onChange={(e) => {
                const a = sources.find((a) => a.id === e.target.value);
                edit({
                  when: a ? { id: a.id, value: options(a)[0] } : undefined,
                });
              }}
            >
              <option value="">همیشه نمایش بده</option>
              {sources.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          {source && (
            <label>
              اگر پاسخ برابر بود با
              <select
                value={f.when?.value}
                onChange={(e) =>
                  edit({ when: { id: source.id, value: e.target.value } })
                }
              >
                {!options(source).includes(f.when!.value) && (
                  <option value={f.when!.value}>گزینه حذف شده</option>
                )}
                {options(source).map((o, i) => (
                  <option key={i}>{o}</option>
                ))}
              </select>
            </label>
          )}
          <small>شرط را بر اساس پاسخ فیلدهای انتخابی قبلی تنظیم کنید.</small>
        </>
      ) : (
        <>
          <label>
            نام فرم
            <input
              maxLength={80}
              value={b.title}
              onChange={(e) => update({ ...b, title: e.target.value })}
            />
          </label>
          <label>
            توضیحات
            <textarea
              maxLength={300}
              rows={3}
              value={b.description}
              onChange={(e) => update({ ...b, description: e.target.value })}
            />
          </label>
          <label>
            متن دکمه
            <input
              value={b.submit}
              maxLength={40}
              onChange={(e) => update({ ...b, submit: e.target.value })}
            />
          </label>
          <span>رنگ فرم</span>
          <div className="flex gap-2 flex-wrap">
            {themes.map((theme, i) => (
              <button
                key={theme}
                aria-label={["بنفش", "سبز", "آبی", "صورتی", "نارنجی"][i]}
                aria-pressed={theme === b.theme}
                style={{
                  background: theme,
                  width: 30,
                  height: 30,
                  borderRadius: 99,
                  color: "white",
                }}
                onClick={() => update({ ...b, theme })}
              >
                {theme === b.theme ? "✓" : ""}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
