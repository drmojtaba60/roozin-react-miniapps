import { useRef, useState, type PointerEvent } from "react";
import { Pencil, Diamond, AlarmClock } from "lucide-react";
import { formatter, ms, dueLabel, number } from "../shared/dates";
import { change, shift, end, type Task } from "../shared/ganttModel";
const weekDay = formatter({ weekday: "short" });
const short = formatter({ day: "numeric", month: "short" });
export const fa = (n: number) => n.toLocaleString("fa");
export const date = (n: number) => dueLabel.format(n * ms);
type Edge = "move" | "start" | "finish";
type Gesture = {
  x: number;
  step: number;
  task: Task;
  pointer: number;
  edge: Edge;
};
export function Timeline({
  items,
  today,
  from,
  count,
  edit,
  commit,
  focus,
}: {
  items: Task[];
  today: number;
  from: number;
  count: number;
  edit: (t: Task) => void;
  commit: (list: Task[]) => void;
  focus: (day: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<Gesture | null>(null);
  const moved = useRef(false);
  const [preview, paint] = useState<Task[]>();
  const list = preview ?? items;
  const days = Array.from({ length: count }, (_, i) => from + i);
  const percent = (n: number) => (100 * n) / count + "%";
  const inside = (d: number) => d >= from && d < from + count;
  function release() {
    drag.current = null;
    paint(undefined);
  }
  function update(e: PointerEvent, finish = false) {
    const g = drag.current;
    if (!g || e.pointerId !== g.pointer) return;
    const delta = Math.round((g.x - e.clientX) / g.step);
    if (delta) moved.current = true;
    const next = change(items, shift(g.task, delta, g.edge));
    if (finish) {
      if (delta) commit(next);
      release();
    } else if (moved.current) paint(next);
  }
  function handle(t: Task, edge: Edge) {
    const label =
      { start: "شروع", finish: "پایان", move: "جابجایی" }[edge] + " " + t.title;
    return (
      <button
        key={edge}
        className={"gtHandle gt-" + edge}
        aria-label={label}
        title={label + " · " + date(t.start) + " تا " + date(end(t) - 1)}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || drag.current) return;
          moved.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            x: e.clientX,
            step: ref.current!.clientWidth / count,
            task: t,
            pointer: e.pointerId,
            edge,
          };
        }}
        onPointerMove={(e) => update(e)}
        onPointerUp={(e) => update(e, true)}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onClick={(e) => {
          if (!e.detail || !moved.current) edit(t);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            release();
            return;
          }
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            commit(
              change(items, shift(t, e.key === "ArrowLeft" ? 1 : -1, edge)),
            );
          }
        }}
      >
        {edge === "move" ? (
          t.milestone ? (
            <Diamond fill="currentColor" />
          ) : (
            fa(t.progress) + "٪"
          )
        ) : null}
      </button>
    );
  }

  const active = preview?.find((t) => t.id === drag.current?.task.id);
  return (
    <div className="gtPane">
      <div
        className="gtGrid"
        style={{ "--days": count } as import("react").CSSProperties}
      >
        <div className="gtCorner">
          فعالیت و مسئول <span>{fa(items.length)} مورد</span>
        </div>
        <div
          className="gtDates"
          style={{ gridTemplateColumns: "repeat(" + count + ",1fr)" }}
        >
          {days.map((d) => (
            <div
              key={d}
              title={date(d)}
              className={d === today ? "gtToday" : ""}
            >
              <span>
                {count === 35 ? "" : weekDay.format(d * ms).slice(0, 1)}
              </span>
              <strong>{fa(number(d))}</strong>
            </div>
          ))}
        </div>
        <div>
          {list.map((t) => (
            <button key={t.id} className="gtName" onClick={() => edit(t)}>
              <span>
                <strong>{t.title}</strong>
                <small>
                  {t.owner || "بدون مسئول"} ·{" "}
                  {t.milestone ? "نقطه عطف" : fa(t.days) + " روز"} ·{" "}
                  {fa(t.progress)}٪
                </small>
              </span>
              {end(t) <= today && t.progress < 100 ? (
                <AlarmClock className="text-rose-500" aria-label="عقب‌افتاده" />
              ) : (
                <Pencil />
              )}
            </button>
          ))}
        </div>
        <div className="gtPlot" ref={ref}>
          {days.map((d) => (
            <div
              key={d}
              className={
                "gtColumn " +
                (d === today ? "gtNow" : (d + 4) % 7 === 5 ? "gtFri" : "")
              }
              style={{ right: percent(d - from), width: percent(1) }}
            />
          ))}
          {!!list.length && (
            <svg
              className="gtLines"
              aria-hidden="true"
              viewBox={"0 0 " + count * 40 + " " + list.length * 68}
              preserveAspectRatio="none"
            >
              {list.map((t, i) =>
                t.after.map((id) => {
                  const j = list.findIndex((a) => a.id === id);
                  const x = (from + count - end(list[j])) * 40 + 5,
                    y = j * 68 + 34;
                  const to = (from + count - t.start) * 40 - 5,
                    b = i * 68 + 34;
                  const bend = b + (j < i ? -29 : 29);
                  return (
                    <path
                      key={id + t.id + ":" + i}
                      d={
                        "M " +
                        x +
                        " " +
                        y +
                        " H " +
                        (x - 12) +
                        " V " +
                        bend +
                        " H " +
                        (to + 11) +
                        " V " +
                        b +
                        " H " +
                        to +
                        " m 5 -4 l -5 4 5 4"
                      }
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }),
              )}
            </svg>
          )}
          {list.map((t, i) => {
            const visible =
              inside(t.start) ||
              inside(end(t) - 1) ||
              (t.start < from && end(t) > from);
            if (!visible && drag.current?.task.id !== t.id)
              return (
                <button
                  key={t.id}
                  className="gtOff"
                  style={{
                    top: i * 68 + 14,
                    [t.start < from ? "right" : "left"]: 4,
                  }}
                  onClick={() => focus(t.start)}
                >
                  {t.start < from ? "→ " : ""}
                  {short.format(t.start * ms)}
                  {t.start >= from ? " ←" : ""}
                </button>
              );
            const tone = t.milestone
              ? "milestone"
              : t.progress === 100
                ? "done"
                : end(t) <= today
                  ? "late"
                  : t.progress
                    ? "activeTask"
                    : "planned";
            return (
              <div
                key={t.id}
                className={"gtBar " + tone}
                style={{
                  right: percent(t.start - from),
                  width: percent(t.days),
                  top: i * 68 + 17,
                }}
              >
                <div className="gtFill" style={{ width: t.progress + "%" }} />
                {handle(t, "move")}
                {!t.milestone && (
                  <>
                    {handle(t, "start")}
                    {handle(t, "finish")}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {active && (
        <div className="gtTip">
          {active.title} · {date(active.start)} تا {date(end(active) - 1)}
        </div>
      )}
    </div>
  );
}
