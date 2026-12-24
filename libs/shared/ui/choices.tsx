import { useId, useState } from "react";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { RadioGroup as R } from "radix-ui";
import { type Choice, IconButton } from "./actions";
import { Select, Checkbox, SearchInput } from "./fields";
export type TreeOption = Choice & { children?: readonly TreeOption[] };
export function Cascader({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly TreeOption[];
  value: readonly string[];
  onChange: (path: string[]) => void;
  label: string;
}) {
  const levels: (readonly TreeOption[])[] = [];
  let nodes: readonly TreeOption[] | undefined = options;
  // تغییر والد همهٔ انتخاب‌های پایین‌تر را از مسیر حذف می‌کند.
  while (nodes?.length) {
    levels.push(nodes);
    const id: string | undefined = value[levels.length - 1];
    nodes = nodes.find((o) => o.value === id)?.children;
  }
  return (
    <div className="rx-levels">
      {levels.map((items, i) => (
        <Select
          key={i}
          label={i ? label + " · سطح " + (i + 1).toLocaleString("fa") : label}
          options={[{ value: "", label: "انتخاب کنید" }, ...items]}
          value={value[i] ?? ""}
          onChange={(e) =>
            onChange([
              ...value.slice(0, i),
              ...(e.target.value ? [e.target.value] : []),
            ])
          }
        />
      ))}
    </div>
  );
}
export function TreeSelect({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly TreeOption[];
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const name = useId();
  function branch(
    items: readonly TreeOption[],
    disabled = false,
  ): React.ReactNode {
    return (
      <ul className="rx-tree">
        {items.map((o) => (
          <li key={o.value}>
            {o.children?.length ? (
              <details open>
                <summary>{o.label}</summary>
                {branch(o.children, disabled || !!o.disabled)}
              </details>
            ) : (
              <label>
                <input
                  className="rz-radio"
                  type="radio"
                  name={name}
                  checked={value === o.value}
                  disabled={disabled || o.disabled}
                  onChange={() => onChange(o.value)}
                />
                {o.label}
              </label>
            )}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <fieldset>
      <legend>{label}</legend>
      {branch(options)}
    </fieldset>
  );
}
export function Transfer({
  options,
  value,
  onChange,
}: {
  options: readonly Choice[];
  value: readonly string[];
  onChange: (next: string[]) => void;
}) {
  const [marks, set] = useState<string[]>([]),
    [queries, search] = useState(["", ""]);
  const visible = (side: number) =>
    options.filter(
      (o) =>
        Number(value.includes(o.value)) === side &&
        o.label.toLowerCase().includes(queries[side].trim().toLowerCase()),
    );
  const ids = (side: number) =>
    visible(side)
      .filter((o) => !o.disabled && marks.includes(o.value))
      .map((o) => o.value);
  function move(side: number) {
    const selected = ids(side);
    onChange(
      side
        ? value.filter((v) => !selected.includes(v))
        : [...value, ...selected],
    );
    set([]);
  }
  function pane(side: number, title: string) {
    return (
      <div className="rx-pane">
        <SearchInput
          label={title}
          placeholder="جست‌وجو…"
          value={queries[side]}
          onChange={(e) =>
            search(queries.map((q, i) => (side === i ? e.target.value : q)))
          }
        />
        {visible(side).map((o) => (
          <Checkbox
            key={o.value}
            label={o.label}
            disabled={o.disabled}
            checked={marks.includes(o.value)}
            onChange={(e) =>
              set(
                e.target.checked
                  ? [...marks, o.value]
                  : marks.filter((v) => v !== o.value),
              )
            }
          />
        ))}
        {!visible(side).length && <p>گزینه‌ای نیست</p>}
      </div>
    );
  }
  return (
    <div className="rx-transfer">
      {pane(0, "موجود")}
      <div>
        <IconButton
          label="افزودن انتخاب‌ها"
          disabled={!ids(0).length}
          icon={<ChevronLeft />}
          onClick={() => move(0)}
        />
        <IconButton
          label="برگرداندن انتخاب‌ها"
          disabled={!ids(1).length}
          icon={<ChevronRight />}
          onClick={() => move(1)}
        />
      </div>
      {pane(1, "منتخب")}
    </div>
  );
}
export function Rate({
  label,
  value,
  onChange,
  count = 5,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  count?: number;
  disabled?: boolean;
}) {
  const [hover, set] = useState(0);
  return (
    <R.Root
      dir="rtl"
      aria-label={label}
      disabled={disabled}
      className="rx-rate"
      value={String(value)}
      onValueChange={(v) => onChange(Number(v))}
      onMouseLeave={() => set(0)}
    >
      {Array.from({ length: count }, (_, i) => (
        <R.Item
          key={i}
          value={String(i + 1)}
          aria-label={i + 1 + " ستاره"}
          onMouseEnter={() => !disabled && set(i + 1)}
        >
          <Star fill={i < (hover || value) ? "currentColor" : "none"} />
        </R.Item>
      ))}
    </R.Root>
  );
}
export function ColorPicker({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="rx-color">
      {label}
      <input
        type="color"
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <code dir="ltr">{value}</code>
    </label>
  );
}
