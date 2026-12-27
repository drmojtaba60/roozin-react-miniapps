import { z } from "zod";
export const names = {
  metric: "کارت آماری",
  chart: "نمودار",
  table: "جدول هزینه‌ها",
  calendar: "تقویم شمسی",
  note: "یادداشت",
  timer: "تایمر",
  market: "طلا و ارز",
  tasks: "کارهای من",
};
export type Kind = keyof typeof names;
export const kinds = Object.keys(names) as Kind[];
export const colors = [
  "#7659e8",
  "#078c80",
  "#cd6530",
  "#3677db",
  "#d04984",
] as const;
const widget = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(kinds),
  title: z.string().trim().min(1).max(48),
  x: z.int().min(0),
  y: z.int().min(0).max(500),
  w: z.int().min(3).max(12),
  h: z.int().min(2).max(10),
  color: z.enum(colors),
  content: z.string().max(2000),
  option: z.int().min(0).max(5),
  minutes: z.int().min(1).max(120),
  chart: z.enum(["area", "bar", "line", "donut", "pie"]),
});
export type Widget = z.infer<typeof widget>;
export function overlaps(a: Widget, b: Widget) {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  );
}
export const schema = z
  .object({
    version: z.literal(1),
    title: z.string().trim().min(1).max(50),
    widgets: z.array(widget).max(32),
  })
  .refine((b) =>
    b.widgets.every(
      (w, i) =>
        w.x + w.w <= 12 &&
        w.option < options[w.kind].length &&
        !b.widgets.slice(0, i).some((p) => p.id === w.id || overlaps(p, w)),
    ),
  );
export type Board = z.infer<typeof schema>;
export const options: Record<Kind, string[]> = {
  metric: ["درصد تکمیل کارها", "کارهای باز", "هزینهٔ امروز", "کارهای انجام‌شده"],
  chart: ["دادهٔ نمایشی", "هزینه‌های هفت روز اخیر", "وضعیت کارها"],
  tasks: ["همه", "باز", "انجام‌شده"],
  table: ["جدیدترین", "بیشترین مبلغ"],
  calendar: ["ماه جاری", "ماه بعد"],
  timer: ["شمارش معکوس"],
  note: ["متن آزاد"],
  market: ["طلا", "سکه", "دلار", "یورو", "پوند", "تتر"],
};
const size: Record<Kind, [number, number]> = {
  metric: [4, 2],
  chart: [8, 5],
  tasks: [4, 4],
  note: [4, 3],
  calendar: [4, 5],
  timer: [4, 3],
  table: [8, 4],
  market: [4, 3],
};
export function create(kind: Kind, id: string): Widget {
  const [w, h] = size[kind];
  return {
    id,
    kind,
    title: names[kind],
    x: 0,
    y: 0,
    w,
    h,
    color: colors[kinds.indexOf(kind) % 5],
    option: 0,
    minutes: 25,
    chart: "area",
    content: "",
  };
}
export const initial: Board = {
  version: 1,
  title: "فضای کار من",
  widgets: [
    {
      ...create("chart", "trend"),
      title: "روند فعالیت هفتگی",
      color: colors[0],
    },
    {
      ...create("metric", "progress"),
      title: "پیشرفت کارها",
      color: colors[1],
      x: 8,
    },
    { ...create("timer", "time"), title: "زمان تمرکز", x: 8, y: 2 },
    { ...create("tasks", "todo"), w: 4, y: 5 },
    {
      ...create("note", "memo"),
      x: 4,
      y: 5,
      h: 4,
      content: "امروز روی چه چیزی تمرکز می‌کنم؟",
    },
    { ...create("calendar", "date"), x: 8, y: 5 },
  ],
};
export function geometry(w: Widget, dx: number, dy: number, resize: boolean) {
  if (resize)
    return {
      ...w,
      w: Math.min(12 - w.x, Math.max(3, w.w + dx)),
      h: Math.min(10, Math.max(2, w.h + dy)),
    };
  return {
    ...w,
    x: Math.min(12 - w.w, Math.max(0, w.x + dx)),
    y: Math.min(180, Math.max(0, w.y + dy)),
  };
}
export const ordered = (items: Widget[]) =>
  items.slice().sort((a, b) => a.y - b.y || a.x - b.x);
function free(w: Widget, placed: Widget[]) {
  let box = w;
  while (true) {
    const hits = placed.filter((p) => overlaps(p, box));
    if (!hits.length) return box;
    box = { ...box, y: Math.max(...hits.map((p) => p.y + p.h)) };
  }
}
// فقط کارت‌های برخوردکننده به ردیف آزاد بعدی منتقل می‌شوند.
export function arrange(items: Widget[], target: Widget) {
  const placed = [target];
  for (const w of ordered(items))
    if (w.id !== target.id) placed.push(free(w, placed));
  return placed.some((w) => w.y > 500) ? items : ordered(placed);
}
export function pack(items: Widget[]) {
  const result: Widget[] = [];
  let x = 0,
    y = 0,
    height = 0;
  for (const w of items) {
    if (x + w.w > 12) {
      x = 0;
      y += height;
      height = 0;
    }
    result.push({ ...w, x, y });
    x += w.w;
    height = Math.max(height, w.h);
  }
  return result;
}
export function insert(items: Widget[], w: Widget) {
  for (let y = 0; y <= 500; y++)
    for (let x = 0; x <= 12 - w.w; x++) {
      const next = { ...w, x, y };
      if (!items.some((p) => overlaps(next, p)))
        return ordered([...items, next]);
    }
  return pack([...items, w]);
}
export function reorder(items: Widget[], id: string, index: number) {
  const list = ordered(items);
  const old = list.findIndex((w) => w.id === id);
  if (old === index || old < 0) return items;
  list.splice(Math.max(0, index), 0, ...list.splice(old, 1));
  return pack(list);
}
export type History = { past: Board[]; board: Board; future: Board[] };
export function history(s: History, action: Board | "undo" | "redo"): History {
  if (action === "undo")
    return !s.past.length
      ? s
      : {
          past: s.past.slice(0, -1),
          board: s.past.at(-1)!,
          future: [s.board, ...s.future],
        };
  if (action === "redo")
    return !s.future.length
      ? s
      : {
          past: [...s.past, s.board],
          board: s.future[0],
          future: s.future.slice(1),
        };
  if (JSON.stringify(action) === JSON.stringify(s.board)) return s;
  return { past: [...s.past.slice(-49), s.board], board: action, future: [] };
}
