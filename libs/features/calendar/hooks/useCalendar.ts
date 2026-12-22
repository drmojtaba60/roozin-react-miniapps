import { useState } from "react";
import { useMeetings } from "../stores";
import type { Meeting } from "../types";
import { localDay, monthRange } from "../../../shared/dates";
export function useCalendar() {
  const today = localDay();
  const [selected, select] = useState(today);
  const [edit, setEdit] = useState<Meeting>();
  const { items, save, remove } = useMeetings();
  // بازهٔ ماه از start تا پیش از end است. در جاوااسکریپت یکشنبه صفر و شنبه شش است.
  // با انتقال شنبه به ستون صفر، offset تعداد خانه‌های ماه قبل در ردیف اول را می‌دهد.
  const { start, end, offset } = monthRange(selected);
  // قالب ثابت HH:mm ترتیب متنی و زمانی را یکسان می‌کند.
  // ابتدا فیلتر می‌کنیم تا sort فقط آرایهٔ تازه را تغییر دهد و ترتیب مخزن حفظ شود.
  const events = (d: number) =>
    items
      .filter((i) => i.date === d)
      .sort((a, b) => a.time.localeCompare(b.time));
  const add = (date: number) =>
    setEdit({
      date,
      title: "",
      note: "",
      time: "10:00",
      color: 0,
      id: crypto.randomUUID(),
    });
  const existing = items.some((i) => i.id === edit?.id);
  return {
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
  };
}
