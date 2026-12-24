import { useId, type ReactNode } from "react";
import { Check, ChevronLeft, X } from "lucide-react";
import RSelect from "react-select";
import { Button, type Choice } from "./actions";
import "./navigation.css";

export type BreadcrumbItem = {
  label: string;
  icon?: ReactNode;
  href?: string;
  onSelect?: () => void;
};
export function Breadcrumb({
  items,
  separator = <ChevronLeft />,
  label = "مسیر صفحه",
}: {
  items: readonly BreadcrumbItem[];
  separator?: ReactNode;
  label?: string;
}) {
  return (
    <div role="navigation" aria-label={label}>
      <ol className="rz-path">
        {items.map((item, k) => {
          const current = k === items.length - 1,
            content = (
              <>
                {item.icon}
                {item.label}
              </>
            );
          return (
            <li key={k}>
              {k > 0 && <span aria-hidden>{separator}</span>}
              {current ? (
                <span aria-current="page">{content}</span>
              ) : item.href ? (
                <a href={item.href}>{content}</a>
              ) : item.onSelect ? (
                <button type="button" onClick={item.onSelect}>
                  {content}
                </button>
              ) : (
                <span>{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
export { Breadcrumb as Breadcrumbs };

export type StepStatus = "wait" | "process" | "finish" | "error";
export type StepItem = {
  title: string;
  description?: string;
  icon?: ReactNode;
  status?: StepStatus;
  disabled?: boolean;
};
export function Steps({
  items,
  current,
  status = "process",
  onChange,
  vertical = false,
}: {
  items: readonly (string | StepItem)[];
  current: number;
  status?: StepStatus;
  onChange?: (index: number) => void;
  vertical?: boolean;
}) {
  return (
    <ol className="rz-flow" data-vertical={vertical}>
      {items.map((raw, i) => {
        const item = typeof raw === "string" ? { title: raw } : raw;
        const state =
          item.status ??
          (i === current ? status : i < current ? "finish" : "wait");
        const content = (
          <>
            <span className="rz-step-icon" aria-hidden>
              {item.icon ??
                (state === "finish" ? (
                  <Check />
                ) : state === "error" ? (
                  <X />
                ) : (
                  (i + 1).toLocaleString("fa")
                ))}
            </span>
            <span>
              {item.title}
              <span className="sr-only">
                {" "}
                {
                  {
                    wait: "در انتظار",
                    process: "در حال انجام",
                    finish: "تکمیل شده",
                    error: "خطا",
                  }[state]
                }
              </span>
              {item.description && <small>{item.description}</small>}
            </span>
          </>
        );
        return (
          <li
            key={i}
            data-state={state}
            aria-current={current === i ? "step" : undefined}
          >
            {onChange ? (
              <button
                type="button"
                disabled={item.disabled}
                onClick={() => onChange(i)}
              >
                {content}
              </button>
            ) : (
              <div>{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** نوع خروجی انتخاب تکی و چندگانه با گزینهٔ multiple در زمان کامپایل کنترل می‌شود. */
export type DropdownProps = {
  label: string;
  options: readonly Choice[];
  searchable?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  loading?: boolean;
  placeholder?: string;
  name?: string;
  error?: string;
  filter?: (item: Choice, q: string) => boolean;
} & (
  | {
      multiple: true;
      value: readonly string[];
      onChange: (v: string[]) => void;
    }
  | {
      multiple?: false;
      value: string | null;
      onChange: (v: string | null) => void;
    }
);
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15))
    .trim();
export function DropdownList(props: DropdownProps) {
  const id = useId();
  const {
    label,
    options,
    searchable = false,
    clearable = true,
    loading,
    disabled,
    placeholder,
    name,
    error,
    filter,
  } = props;
  const selected = new Set(props.multiple ? props.value : [props.value]);
  return (
    <div className="rz-field">
      <label htmlFor={id}>{label}</label>
      <RSelect<Choice, boolean>
        inputId={id}
        instanceId={id}
        name={name}
        isRtl
        unstyled
        classNamePrefix="rz-choice"
        isMulti={!!props.multiple}
        isSearchable={searchable}
        isClearable={clearable}
        isLoading={loading}
        isDisabled={disabled}
        options={options}
        isOptionDisabled={(o) => !!o.disabled}
        closeMenuOnSelect={!props.multiple}
        hideSelectedOptions={false}
        aria-invalid={!!error}
        aria-errormessage={error ? id + "-error" : undefined}
        placeholder={
          placeholder ?? (searchable ? "جست‌وجو و انتخاب…" : "انتخاب کنید")
        }
        noOptionsMessage={() => "گزینه‌ای پیدا نشد"}
        loadingMessage={() => "در حال دریافت…"}
        filterOption={(o, q) =>
          filter ? filter(o.data, q) : normalize(o.label).includes(normalize(q))
        }
        value={options.filter((o) => selected.has(o.value))}
        onChange={(v) => {
          const values = Array.isArray(v)
            ? v.map((o) => o.value)
            : v
              ? [(v as Choice).value]
              : [];
          if (props.multiple) props.onChange(values);
          else props.onChange(values[0] ?? null);
        }}
      />
      {error && (
        <small id={id + "-error"} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
export { DropdownList as DropDownList };

export function Pagination({
  page,
  pages,
  onChange,
  label = "صفحه‌بندی",
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  label?: string;
}) {
  const numbers = Array.from(new Set([1, page - 1, page, page + 1, pages]))
    .filter((n) => n > 0 && n <= pages)
    .sort((a, b) => a - b);
  return (
    <div role="navigation" aria-label={label} className="rz-pagination">
      <Button
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        قبلی
      </Button>
      {numbers.map((n, i) => (
        <div key={n}>
          {i > 0 && n - numbers[i - 1] > 1 && <span>…</span>}
          <Button
            aria-current={n === page ? "page" : undefined}
            aria-label={"صفحهٔ " + n.toLocaleString("fa")}
            size="sm"
            variant={n === page ? "solid" : "ghost"}
            onClick={() => onChange(n)}
          >
            {n.toLocaleString("fa")}
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="outline"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        بعدی
      </Button>
    </div>
  );
}
