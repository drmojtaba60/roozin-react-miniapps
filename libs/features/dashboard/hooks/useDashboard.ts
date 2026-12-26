import { hrefFor } from "../../../shared/routes";
import { useEffect, useState } from "react";
import { useTasks } from "../../tasks/stores";
import { useMeetings } from "../../calendar/stores";
import { useItems as useHabits } from "../../habits/stores";
import { useItems as useNotes } from "../../notes/stores";
import { useItems as useExpenses } from "../../expenses/stores";
import { report } from "../../expenses/services";
import { localDay, monthRange } from "../../../shared/dates";
import { summarize } from "../services";
/** دادهٔ مشتق‌شده را دوباره در IndexedDB نمی‌نویسیم تا پس از ویرایش، آمار قدیمی باقی نماند. */
export function useDashboard(length: number) {
  const [today, set] = useState(localDay);
  useEffect(() => {
    const refresh = () => set(localDay());
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const tasks = useTasks((s) => s.items),
    meetings = useMeetings((s) => s.items),
    habits = useHabits((s) => s.items),
    notes = useNotes((s) => s.items),
    expenses = useExpenses((s) => s.items);
  const { start, end } = monthRange(today);
  const agenda = [
    ...meetings
      .filter((m) => m.date >= today)
      .map((m) => ({
        key: "m" + m.id,
        title: m.title,
        day: m.date,
        time: m.time,
        path: hrefFor("calendar"),
      })),
    ...tasks
      .filter((t) => !t.done && t.due !== undefined && t.due >= today)
      .map((t) => ({
        key: "t" + t.id,
        title: t.title,
        day: t.due!,
        time: "",
        path: hrefFor("tasks"),
      })),
  ].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  return {
    today,
    tasks,
    agenda,
    habits,
    notes,
    expenses: report(expenses, start, end),
    ...summarize(tasks, meetings, today, length),
  };
}
