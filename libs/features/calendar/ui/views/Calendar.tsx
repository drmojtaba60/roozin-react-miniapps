import { canEdit } from "../../../../shared/storage";
import { ZodForm } from "../../../../shared/forms/ZodForm";
import { Input, TimeInput } from "../../../../shared/ui/fields";
import { meetingSchema } from "../../schemas/meeting";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarPlus,
  Clock,
} from "lucide-react";

import { Modal, num } from "../../../../shared";
import {
  formatter,
  month,
  first,
  ms,
  full,
  number,
} from "../../../../shared/dates";
import { colors, week } from "../../constants";
import { useCalendar } from "../../hooks/useCalendar";
import { DayTasks } from "../../../tasks/ui/containers/TaskList";
import { useDueTasks } from "../../../tasks/hooks/useDueTasks";
import { useTasks } from "../../../tasks/stores";
export function Calendar() {
  const {
    today,
    selected,
    select,
    edit,
    setEdit,
    save,
    remove,
    start,
    end,
    offset,
    events,
    add,
    existing,
  } = useCalendar();
  const due = useDueTasks();
  const phase = useTasks((s) => s.storage.phase);
  return (
    <>
      <header>
        <h1>تقویم ماهانه</h1>
        <button className="primary" onClick={() => add(selected)}>
          <Plus />
          ملاقات جدید
        </button>
      </header>
      <div className="layout">
        <section>
          <header>
            <h2>{month.format(selected * ms)}</h2>
            <div className="flex gap-2">
              <button className="bordered" onClick={() => select(today)}>
                امروز
              </button>
              <button
                aria-label="ماه قبل"
                onClick={() => select(first(start - 1))}
              >
                <ChevronRight />
              </button>
              <button aria-label="ماه بعد" onClick={() => select(end)}>
                <ChevronLeft />
              </button>
            </div>
          </header>
          <div className="grid grid-cols-7">
            {week.map((w) => (
              <b key={w}>{w}</b>
            ))}
            {Array.from(
              { length: Math.ceil((end - start + offset) / 7) * 7 },
              (_, i) => {
                const d = start - offset + i,
                  meetings = events(d),
                  tasks = due.get(d) ?? [],
                  list = [...tasks.slice(0, 1), ...meetings, ...tasks.slice(1)];
                return (
                  <button
                    key={d}
                    aria-label={full.format(d * ms)}
                    aria-pressed={selected === d}
                    className={"cell " + (d < start || d >= end ? "muted" : "")}
                    onClick={() => select(d)}
                    onDoubleClick={() => add(d)}
                  >
                    <span className={d === today ? "today" : ""}>
                      {num(number(d))}
                    </span>
                    {list.slice(0, 2).map((e) => (
                      <em
                        key={e.id}
                        style={{
                          color:
                            "done" in e
                              ? e.done
                                ? "#818698"
                                : "#1266b5"
                              : colors[e.color],
                        }}
                      >
                        {"done" in e ? (e.done ? "✓ " : "□ ") : ""}
                        {e.title}
                      </em>
                    ))}
                    {list.length > 2 && <small>+{num(list.length - 2)}</small>}
                  </button>
                );
              },
            )}
          </div>
        </section>
        <aside>
          <div className="scene">
            <small>{today === selected ? "امروز" : "روز انتخاب‌شده"}</small>
            <h2>{full.format(selected * ms)}</h2>
          </div>
          {canEdit(phase) && (
            <DayTasks date={selected} items={due.get(selected) ?? []} />
          )}
          <header>
            <strong>ملاقات‌ها ({num(events(selected).length)})</strong>
            <button aria-label="افزودن ملاقات" onClick={() => add(selected)}>
              <Plus />
            </button>
          </header>
          {events(selected).map((e) => (
            <button
              key={e.id}
              className="row"
              style={{ borderColor: colors[e.color] }}
              onClick={() => setEdit(e)}
            >
              <small>
                <Clock />
                {e.time.toLocaleString().replace(/\d/g, (n) => num(+n))}
              </small>
              <strong>{e.title}</strong>
              <p>{e.note}</p>
            </button>
          ))}
          {!events(selected).length && (
            <article>
              <CalendarPlus />
              <p>برای این روز ملاقاتی ندارید</p>
              <button onClick={() => add(selected)}>+ ثبت ملاقات</button>
            </article>
          )}
        </aside>
      </div>
      {edit && (
        <Modal
          title={existing ? "ویرایش ملاقات" : "ملاقات جدید"}
          close={() => setEdit(undefined)}
        >
          <ZodForm
            schema={meetingSchema}
            draft={edit}
            fields={["title", "time"]}
            onValid={(data) => {
              save(data);
              select(data.date);
              setEdit(undefined);
            }}
          >
            {(errors) => (
              <>
                <Input
                  label="پیام ملاقات"
                  name="title"
                  error={errors.title}
                  required
                  autoFocus
                  value={edit.title}
                  onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                />
                <header>
                  <button
                    type="button"
                    aria-label="روز قبل"
                    onClick={() => setEdit({ ...edit, date: edit.date - 1 })}
                  >
                    <ChevronRight />
                  </button>
                  {full.format(edit.date * ms)}{" "}
                  {num(
                    Number(
                      formatter({
                        year: "numeric",
                        numberingSystem: "latn",
                      }).format(edit.date * ms),
                    ),
                  )}
                  <button
                    type="button"
                    aria-label="روز بعد"
                    onClick={() => setEdit({ ...edit, date: edit.date + 1 })}
                  >
                    <ChevronLeft />
                  </button>
                </header>
                <TimeInput
                  name="time"
                  label="ساعت"
                  required
                  error={errors.time}
                  value={edit.time}
                  onChange={(e) => setEdit({ ...edit, time: e.target.value })}
                />
                <label>
                  توضیحات
                  <textarea
                    value={edit.note}
                    onChange={(e) => setEdit({ ...edit, note: e.target.value })}
                  />
                </label>
                <div className="flex gap-3">
                  {colors.map((c, i) => (
                    <button
                      key={c}
                      aria-label={"رنگ " + num(i + 1)}
                      type="button"
                      className="swatch"
                      style={{ background: c }}
                      onClick={() => setEdit({ ...edit, color: i })}
                    >
                      {edit.color === i ? "✓" : ""}
                    </button>
                  ))}
                </div>
                <header>
                  <button className="primary">ذخیره ملاقات</button>
                  {existing && (
                    <button
                      type="button"
                      className="text-red-600"
                      onClick={() => {
                        if (confirm("ملاقات حذف شود؟")) {
                          remove(edit.id);
                          setEdit(undefined);
                        }
                      }}
                    >
                      حذف ملاقات
                    </button>
                  )}
                </header>
              </>
            )}
          </ZodForm>
        </Modal>
      )}
    </>
  );
}
