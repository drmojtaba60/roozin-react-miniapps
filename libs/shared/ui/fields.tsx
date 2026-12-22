import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Switch as S, Slider as Range } from "radix-ui";
import { IconButton, type Choice } from "./actions";
import { cx } from "./core";
export type FieldProps = {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClass?: string;
  hideLabel?: boolean;
};
type Control = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};
/** شناسهٔ پایدار برای اتصال عنوان و متن راهنما به ورودی در چند فرم هم‌زمان */
export function Field({
  id,
  label,
  hint,
  error,
  wrapperClass,
  hideLabel,
  children,
}: { id?: string; children: (p: Control) => ReactNode } & FieldProps) {
  const uid = useId(),
    control = id || uid,
    desc = error || hint;
  return (
    <div className={cx("rz-field", wrapperClass)}>
      <label htmlFor={control} className={hideLabel ? "sr-only" : ""}>
        {label}
      </label>
      {children({
        id: control,
        "aria-invalid": !!error,
        "aria-describedby": desc ? control + "-help" : undefined,
      })}
      {desc && (
        <small id={control + "-help"} role={error ? "alert" : undefined}>
          {desc}
        </small>
      )}
    </div>
  );
}
export type InputProps = ComponentProps<"input"> &
  FieldProps & { prefix?: string; suffix?: ReactNode };
export function Input({
  label,
  hint,
  error,
  id,
  wrapperClass,
  hideLabel,
  prefix,
  suffix,
  className,
  ...props
}: InputProps) {
  return (
    <Field {...{ label, hint, error, id, wrapperClass, hideLabel }}>
      {(a) => (
        <div className="rz-control">
          {prefix}
          <input {...props} {...a} className={cx("rz-input", className)} />
          {suffix}
        </div>
      )}
    </Field>
  );
}
export function PasswordInput(props: Omit<InputProps, "type" | "suffix">) {
  const [show, set] = useState(false);
  return (
    <Input
      autoComplete="current-password"
      {...props}
      type={show ? "text" : "password"}
      suffix={
        <IconButton
          label={show ? "پنهان کردن رمز" : "نمایش رمز"}
          aria-pressed={show}
          icon={show ? <EyeOff /> : <Eye />}
          onClick={() => set(!show)}
        />
      }
    />
  );
}
export function SearchInput(props: InputProps) {
  return <Input {...props} type="search" />;
}
export function NumberInput(props: InputProps) {
  return <Input {...props} type="number" />;
}
export function TimeInput(props: InputProps) {
  return <Input {...props} type="time" />;
}
export function FileInput(props: Omit<InputProps, "value" | "defaultValue">) {
  return <Input {...props} type="file" />;
}
export function Textarea({
  label,
  hint,
  error,
  id,
  wrapperClass,
  hideLabel,
  ...props
}: FieldProps & ComponentProps<"textarea">) {
  return (
    <Field {...{ label, hint, error, id, wrapperClass, hideLabel }}>
      {(a) => <textarea rows={4} {...props} {...a} />}
    </Field>
  );
}
export function Select({
  label,
  hint,
  error,
  id,
  wrapperClass,
  hideLabel,
  options,
  children,
  ...props
}: FieldProps & ComponentProps<"select"> & { options?: readonly Choice[] }) {
  return (
    <Field {...{ label, hint, error, id, wrapperClass, hideLabel }}>
      {(a) => (
        <select {...props} {...a}>
          {options?.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
          {children}
        </select>
      )}
    </Field>
  );
}
export function Autocomplete({
  options,
  ...props
}: InputProps & { options: readonly string[] }) {
  const id = useId();
  return (
    <>
      <Input {...props} list={id} />
      <datalist id={id}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </>
  );
}
export function Checkbox({
  label,
  ...props
}: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className="inline-flex items-center gap-2">
      <input {...props} type="checkbox" />
      {label}
    </label>
  );
}
export function RadioGroup({
  label,
  name,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  name: string;
  options: readonly Choice[];
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend>{label}</legend>
      <div className="flex flex-wrap gap-3">
        {options.map((o) => (
          <label key={o.value} className="inline-flex items-center gap-1">
            <input
              className="rz-radio"
              type="radio"
              name={name}
              disabled={o.disabled}
              checked={value === o.value}
              value={o.value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Switch({
  label,
  ...props
}: ComponentProps<typeof S.Root> & { label: string }) {
  return (
    <label className="inline-flex gap-2 items-center">
      <S.Root {...props} className={cx("rz-switch", props.className)}>
        <S.Thumb />
      </S.Root>
      {label}
    </label>
  );
}
export function Slider({
  label,
  ...props
}: ComponentProps<typeof Range.Root> & { label: string }) {
  return (
    <Range.Root
      dir="rtl"
      {...props}
      className={cx("rz-slider", props.className)}
    >
      <Range.Track>
        <Range.Range />
      </Range.Track>
      {(props.value ?? props.defaultValue ?? [0]).map((_, i) => (
        <Range.Thumb key={i} aria-label={label + " " + (i + 1)} />
      ))}
    </Range.Root>
  );
}
