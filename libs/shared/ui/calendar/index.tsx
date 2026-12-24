import { useState, type ReactNode } from "react";
import { ChevronRight, ChevronLeft, CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { rangeFor, formatDay, type CalendarSystem } from "./model";
import { localDay, ms } from "../../dates";
import { Button, IconButton } from "../actions";
export type CalendarProps = {
  system?: CalendarSystem;
  value?: number;
  onChange: (day: number) => void;
  min?: number;
  max?: number;
  disabledDate?: (day: number) => boolean;
  renderDay?: (day: number) => ReactNode;
};
export function Calendar({
  system = "persian",
  value,
  onChange,
  min,
  max,
  disabledDate,
  renderDay,
}: CalendarProps) {
  const today = localDay();
  const [cursor, move] = useState(value ?? today);
  const { start, end, offset } = rangeFor(cursor, system);
  const label = formatDay(system, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const blocked = (day: number) =>
    (min !== undefined && day < min) ||
    (max !== undefined && day > max) ||
    disabledDate?.(day);
  return (
    <div className="rx-calendar">
      <div className="bar">
        <IconButton
          label="ماه قبل"
          icon={<ChevronRight />}
          disabled={min !== undefined && start <= min}
          onClick={() => move(start - 1)}
        />
        <strong aria-live="polite">
          {formatDay(system, { month: "long", year: "numeric" }).format(
            start * ms,
          )}
        </strong>
        <IconButton
          label="ماه بعد"
          icon={<ChevronLeft />}
          disabled={max !== undefined && end > max}
          onClick={() => move(end)}
        />
      </div>
      <div className="rx-days">
        {[..."شیدسچپج"].map((s) => (
          <span key={s}>{s}</span>
        ))}
        {Array.from({ length: end - start }, (_, i) => {
          const d = start + i;
          return (
            <button
              key={d}
              type="button"
              style={!i ? { gridColumnStart: offset + 1 } : undefined}
              aria-current={today === d ? "date" : undefined}
              aria-pressed={d === value}
              title={label.format(d * ms)}
              aria-label={label.format(d * ms)}
              disabled={blocked(d)}
              onClick={() => onChange(d)}
            >
              {(i + 1).toLocaleString("fa")}
              {renderDay?.(d)}
            </button>
          );
        })}
      </div>
      <Button
        variant="link"
        disabled={blocked(today)}
        onClick={() => {
          move(today);
          onChange(today);
        }}
      >
        امروز
      </Button>
    </div>
  );
}
export function DatePicker({
  label,
  disabled,
  ...props
}: CalendarProps & { label: string; disabled?: boolean }) {
  const [open, set] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={set}>
      <Popover.Trigger asChild>
        <Button
          disabled={disabled}
          variant="outline"
          startIcon={<CalendarDays />}
        >
          {label} ·{" "}
          {props.value === undefined
            ? "انتخاب تاریخ"
            : formatDay(props.system ?? "persian", {
                dateStyle: "long",
              }).format(props.value * ms)}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="rz-float"
          sideOffset={6}
          collisionPadding={8}
          aria-label={label}
        >
          <Calendar
            {...props}
            onChange={(d) => {
              props.onChange(d);
              set(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
