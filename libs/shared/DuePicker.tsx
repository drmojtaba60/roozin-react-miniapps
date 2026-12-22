import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { num } from ".";
import {
  localDay,
  first,
  monthRange,
  month,
  ms,
  number,
  dueLabel,
} from "./dates";
export function DuePicker({
  label = "سررسید",
  clearable = true,
  value,
  onChange,
}: {
  label?: string;
  clearable?: boolean;
  value?: number;
  onChange: (d?: number) => void;
}) {
  const [open, toggle] = useState(false);
  const [cursor, move] = useState(value ?? localDay());
  // مرور ماه‌ها فقط مکان تقویم را تغییر می‌دهد. مقدار فرم هنگام انتخاب روز عوض می‌شود.
  const { start, end, offset } = monthRange(cursor);
  function pick(d?: number) {
    onChange(d);
    toggle(false);
    move(d ?? localDay());
  }
  return (
    <div className="picker">
      <div className="flex items-center justify-between">
        {" "}
        {label}
        <button
          type="button"
          className="active"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {value === undefined
            ? "انتخاب تاریخ شمسی"
            : dueLabel.format(value * ms)}
        </button>
        {clearable && value !== undefined && (
          <button type="button" onClick={() => pick()}>
            پاک کردن
          </button>
        )}
      </div>
      {open && (
        <div>
          <div className="flex justify-between items-center">
            <button
              type="button"
              aria-label="ماه قبل"
              onClick={() => move(first(start - 1))}
            >
              <ChevronRight />
            </button>
            {month.format(cursor * ms)}
            <button
              type="button"
              aria-label="ماه بعد"
              onClick={() => move(end)}
            >
              <ChevronLeft />
            </button>
          </div>
          <div className="days">
            {Array.from("شیدسچپج").map((w) => (
              <span key={w}>{w}</span>
            ))}
            {Array.from({ length: end - start }, (_, i) => (
              <button
                type="button"
                key={i}
                aria-label={dueLabel.format((start + i) * ms)}
                style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                className={
                  start + i === value
                    ? "today"
                    : start + i === localDay()
                      ? "active"
                      : ""
                }
                onClick={() => pick(start + i)}
              >
                {num(number(start + i))}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => pick(localDay())}>
            امروز
          </button>
        </div>
      )}
    </div>
  );
}
