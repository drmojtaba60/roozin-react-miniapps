import { useEffect, useRef, useState } from "react";
import { Trash2, X, Check } from "lucide-react";
import {
  schedule,
  kinds,
  type Appointment,
  type Kind,
} from "../../data/appointments";
import { apiError, type Scope } from "../../data/profiles";
import {
  fa,
  iso,
  jump,
  month,
  label,
  minutes,
  clock,
  names,
  type System,
} from "./calendar";
type Props = {
  day: number;
  row?: Appointment;
  personal: boolean;
  system: System;
  scope: Scope;
  close: () => void;
  refresh: () => void;
  done: (day: number, removed: boolean) => void;
};
export function Editor({
  day,
  row,
  personal,
  system,
  scope,
  close,
  refresh,
  done,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const item = row?.details;
  const [date, setDate] = useState(day),
    [allDay, setAll] = useState(item?.end === 1440 || (!row && personal)),
    [confirm, ask] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const cal = month(date, system),
    entity = personal ? "رویداد" : "قرار";
  const [start, begin] = useState(
      clock(item && item.end !== 1440 ? item.start : 540),
    ),
    [end, finish] = useState(clock(item && item.end !== 1440 ? item.end : 600));
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  async function submit(form: HTMLFormElement, remove = false) {
    if (busy) return;
    const api = schedule(scope, personal);
    const fields = new FormData(form);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const details = {
      day: iso(date),
      title: text("title"),
      kind: text("kind") as Kind,
      notes: text("notes"),
      place: text("place"),
      start: allDay ? 0 : minutes(start),
      end: allDay ? 1440 : minutes(end),
    };
    if (!remove && (!details.title || details.start >= details.end)) {
      warn("عنوان را وارد کنید و ساعت پایان را بعد از شروع قرار دهید.");
      return;
    }
    wait(true);
    warn("");
    try {
      if (remove && row) await api.remove(row);
      else await api.save(details, row);
      done(remove ? day : date, remove);
    } catch (e) {
      const failure = apiError(e);
      warn(failure.message);
      if (failure.status === 401) refresh();
    } finally {
      wait(false);
    }
  }
  return (
    <dialog
      className="planEditor"
      ref={ref}
      aria-labelledby="planTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!confirm) void submit(e.currentTarget);
        }}
      >
        <div className="planRow">
          <h2 id="planTitle">{row ? "ویرایش " + entity : entity + " جدید"}</h2>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            aria-label="بستن"
          >
            <X />
          </button>
        </div>
        <fieldset disabled={busy || confirm}>
          <label>
            عنوان
            <input
              name="title"
              autoFocus
              required
              maxLength={100}
              defaultValue={item?.title}
              placeholder={personal ? "مثلاً جشن تولد" : "مثلاً جلسهٔ تیم"}
            />
          </label>
          <div>
            تاریخ {system === "persian" ? "شمسی" : "میلادی"}
            <div className="dateParts">
              <select
                aria-label="روز"
                value={date}
                onChange={(e) => setDate(+e.target.value)}
              >
                {Array.from({ length: cal.until - cal.first }, (_, i) => (
                  <option key={i} value={cal.first + i}>
                    {fa(i + 1)}
                  </option>
                ))}
              </select>
              <select
                aria-label="ماه رویداد"
                value={cal.m}
                onChange={(e) =>
                  setDate(jump(date, +e.target.value - cal.m, system))
                }
              >
                {names[system].map((n, i) => (
                  <option value={i + 1} key={n}>
                    {n}
                  </option>
                ))}
              </select>
              <select
                aria-label="سال رویداد"
                value={cal.year}
                onChange={(e) =>
                  setDate(jump(date, (+e.target.value - cal.year) * 12, system))
                }
              >
                {Array.from({ length: 31 }, (_, i) => cal.year + i - 15).map(
                  (y) => (
                    <option key={y} value={y}>
                      {fa(y)}
                    </option>
                  ),
                )}
              </select>
            </div>
            <small>
              معادل {label(date, system === "persian" ? "gregory" : "persian")}
            </small>
          </div>
          {personal && (
            <label className="allDay">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => setAll(e.target.checked)}
              />
              تمام‌روز
            </label>
          )}
          {!allDay && (
            <div className="planPair">
              <label>
                شروع
                <input
                  required
                  type="time"
                  value={start}
                  onChange={(e) => begin(e.target.value)}
                />
              </label>
              <label>
                پایان
                <input
                  type="time"
                  required
                  value={end}
                  onChange={(e) => finish(e.target.value)}
                />
              </label>
            </div>
          )}
          <div className="planPair">
            <label>
              دسته
              <select
                name="kind"
                defaultValue={item?.kind ?? (personal ? "personal" : "work")}
              >
                {Object.entries(kinds).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              مکان
              <input
                name="place"
                defaultValue={item?.place}
                maxLength={150}
                placeholder="اختیاری"
              />
            </label>
          </div>
          <label>
            یادداشت
            <textarea
              rows={2}
              name="notes"
              defaultValue={item?.notes}
              maxLength={1000}
            />
          </label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {confirm ? (
          <>
            <p>«{item?.title}» حذف شود؟</p>
            <div className="planRow">
              <button type="button" disabled={busy} onClick={() => ask(false)}>
                انصراف
              </button>
              <button
                type="button"
                className="remove"
                disabled={busy}
                onClick={(e) => void submit(e.currentTarget.form!, true)}
              >
                تأیید حذف
              </button>
            </div>
          </>
        ) : (
          <div className="planRow">
            <button className="save" disabled={busy}>
              <Check />
              {busy ? "در حال ثبت…" : "ذخیره " + entity}
            </button>
            {row && (
              <button
                type="button"
                className="remove"
                disabled={busy}
                onClick={() => ask(true)}
              >
                <Trash2 />
                حذف
              </button>
            )}
          </div>
        )}
      </form>
    </dialog>
  );
}
