import {
  Component,
  useState,
  useRef,
  type ReactNode,
  type ErrorInfo,
} from "react";
import { X } from "lucide-react";
import { Button, IconButton, type Choice } from "./actions";
import { Input, Checkbox, type InputProps } from "./fields";
import { Stack, Alert } from "./display";
/** رشتهٔ ورودی حفظ می‌شود تا هنگام تایپ یا جای‌گذاری ارقام محلی، محل مکان‌نما نپرد. */
export function MoneyInput({
  unit = "تومان",
  ...props
}: Omit<InputProps, "type" | "suffix"> & { unit?: string }) {
  return <Input inputMode="numeric" dir="ltr" {...props} suffix={unit} />;
}
export function TagsInput({
  label,
  value,
  onChange,
  limit = 10,
  disabled,
}: {
  label: string;
  value: readonly string[];
  onChange: (tags: string[]) => void;
  limit?: number;
  disabled?: boolean;
}) {
  const [draft, set] = useState("");
  function add() {
    const v = draft.trim();
    if (v && !value.includes(v) && value.length < limit)
      onChange([...value, v]);
    set("");
  }
  return (
    <Stack>
      <Input
        label={label}
        disabled={disabled || value.length >= limit}
        hint="برای ثبت هر برچسب، Enter بزنید."
        value={draft}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (
            !e.nativeEvent.isComposing &&
            ["Enter", ",", "،"].includes(e.key)
          ) {
            e.preventDefault();
            add();
          }
        }}
        suffix={
          <Button
            size="sm"
            disabled={disabled || !draft.trim() || value.length >= limit}
            onClick={add}
          >
            افزودن
          </Button>
        }
      />
      <Stack horizontal>
        {value.map((t) => (
          <span
            className="inline-flex items-center bg-[var(--soft)] rounded-lg ps-2"
            key={t}
          >
            {t}
            <IconButton
              label={"برداشتن " + t}
              size="sm"
              disabled={disabled}
              icon={<X />}
              onClick={() => onChange(value.filter((x) => x !== t))}
            />
          </span>
        ))}
      </Stack>
    </Stack>
  );
}
export function CheckboxGroup({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: readonly Choice[];
  value: readonly string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend>{label}</legend>
      <Stack horizontal>
        {options.map((o) => (
          <Checkbox
            key={o.value}
            label={o.label}
            disabled={o.disabled}
            checked={value.includes(o.value)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...value, o.value]
                  : value.filter((v) => v !== o.value),
              )
            }
          />
        ))}
      </Stack>
    </fieldset>
  );
}
/** فایل‌ها را فقط به والد تحویل می‌دهد. ارسال و اعتبارسنجی سمت سرور وظیفهٔ فیچر مصرف‌کننده است. */
export function FileDropzone({
  label,
  onFiles,
  maxBytes = 5 * 1024 * 1024,
  multiple = false,
  disabled,
}: {
  label: string;
  onFiles: (files: File[]) => void;
  maxBytes?: number;
  multiple?: boolean;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, fail] = useState("");
  function read(files: FileList | null) {
    if (disabled || !files?.length) return;
    const list = Array.from(files);
    if (!multiple && list.length > 1) return fail("فقط یک فایل انتخاب کنید.");
    if (list.some((f) => f.size > maxBytes))
      return fail("حجم فایل از حد مجاز بیشتر است.");
    fail("");
    onFiles(list);
  }
  return (
    <div
      className="border border-dashed border-[var(--rz-border)] rounded-xl p-4 text-center"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        read(e.dataTransfer.files);
      }}
    >
      <input
        style={{ display: "none" }}
        hidden
        type="file"
        ref={input}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          read(e.target.files);
          e.target.value = "";
        }}
      />
      <Button
        disabled={disabled}
        variant="soft"
        onClick={() => input.current?.click()}
      >
        {label}
      </Button>
      <p>
        فایل را اینجا رها کنید. حداکثر {maxBytes.toLocaleString("fa")} بایت برای
        هر فایل
      </p>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
export function Steps({
  items,
  current,
}: {
  items: readonly string[];
  current: number;
}) {
  return (
    <ol className="flex flex-wrap gap-3">
      {items.map((s, i) => (
        <li
          className="rounded-lg p-2 aria-[current=step]:bg-[var(--tint)]"
          key={i}
          aria-current={current === i ? "step" : undefined}
        >
          {(i + 1).toLocaleString("fa")} · {s}
        </li>
      ))}
    </ol>
  );
}
/** دامنهٔ خطا را به نمای فعلی محدود می‌کنیم تا مسیریابی بعد از خطای رندر همچنان کار کند. */
export class ErrorBoundary extends Component<{
  children: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
  fallback?: (retry: () => void) => ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const retry = () => this.setState({ failed: false });
    return (
      this.props.fallback?.(retry) ?? (
        <Alert
          tone="danger"
          action={<Button onClick={retry}>تلاش دوباره</Button>}
        >
          نمایش این بخش ممکن نشد.{" "}
        </Alert>
      )
    );
  }
}
