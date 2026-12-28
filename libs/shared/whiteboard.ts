export type Point = { x: number; y: number };
export type Box = Point & { w: number; h: number };
export const names = {
  select: "انتخاب",
  pan: "حرکت بوم",
  pen: "قلم",
  rect: "مستطیل",
  oval: "بیضی",
  diamond: "لوزی",
  arrow: "فلش و اتصال",
  text: "متن",
  note: "یادداشت",
  erase: "پاک‌کن",
};
export type Tool = keyof typeof names;
export type Kind = Exclude<Tool, "select" | "pan" | "erase">;
export type Shape = Box & {
  id: string;
  kind: Kind;
  angle: number;
  color: string;
  ink: string;
  weight: number;
  label: string;
  points: Point[];
  a?: string;
  b?: string;
};
export const center = (r: Box) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function rotate(p: Point, c: Point, deg: number) {
  const t = (deg * Math.PI) / 180,
    x = p.x - c.x,
    y = p.y - c.y;
  return {
    x: c.x + x * Math.cos(t) - y * Math.sin(t),
    y: c.y + x * Math.sin(t) + y * Math.cos(t),
  };
}
export function bounds(points: Point[]): Box {
  let x = Infinity,
    y = Infinity,
    u = -Infinity,
    v = -Infinity;
  for (const p of points) {
    x = Math.min(x, p.x);
    y = Math.min(y, p.y);
    u = Math.max(u, p.x);
    v = Math.max(v, p.y);
  }
  return points.length
    ? { x, y, w: Math.max(1, u - x), h: Math.max(1, v - y) }
    : { x: 0, y: 0, w: 1, h: 1 };
}
export function stroke(points: Point[]) {
  const box = bounds(points);
  return {
    ...box,
    points: points.map((p) => ({
      x: (p.x - box.x) / box.w,
      y: (p.y - box.y) / box.h,
    })),
  };
}
export function edge(s: Shape, toward: Point) {
  const c = center(s),
    p = rotate(toward, c, -s.angle);
  const x = p.x - c.x,
    y = p.y - c.y,
    u = (2 * Math.abs(x)) / s.w,
    v = (2 * Math.abs(y)) / s.h;
  const k =
    (s.kind === "oval"
      ? Math.hypot(u, v)
      : s.kind === "diamond"
        ? u + v
        : Math.max(u, v)) || 1;
  return rotate({ x: c.x + x / k, y: c.y + y / k }, c, s.angle);
}
export function vertices(s: Shape, list: Shape[]) {
  const c = center(s);
  const points = s.points.map((p) =>
    rotate({ x: s.x + p.x * s.w, y: s.y + p.y * s.h }, c, s.angle),
  );
  if (s.kind !== "arrow") return points;
  const a = list.find((n) => n.id === s.a),
    b = list.find((n) => n.id === s.b);
  return [
    a ? edge(a, b ? center(b) : points[1]) : points[0],
    b ? edge(b, a ? center(a) : points[0]) : points[1],
  ];
}
export function frame(list: Shape[], all = list) {
  return bounds(
    list.flatMap((s) =>
      s.kind === "arrow"
        ? vertices(s, all)
        : [s.x, s.x + s.w].flatMap((x) =>
            [s.y, s.y + s.h].map((y) => rotate({ x, y }, center(s), s.angle)),
          ),
    ),
  );
}
export function without(items: Shape[], ids: string[]) {
  return items.filter(
    (n) => ![n.id, n.a, n.b].some((id) => id && ids.includes(id)),
  );
}
export function layer(items: Shape[], ids: string[], up: boolean) {
  const selected = items.filter((n) => ids.includes(n.id)),
    rest = items.filter((n) => !ids.includes(n.id));
  return up ? [...rest, ...selected] : [...selected, ...rest];
}
export const zoomAt = (v: Point & { z: number }, p: Point, zoom: number) => {
  const z = Math.max(0.08, Math.min(6, zoom));
  return {
    x: p.x - ((p.x - v.x) * z) / v.z,
    y: p.y - ((p.y - v.y) * z) / v.z,
    z,
  };
};
export function shape(
  kind: Kind,
  id: string,
  x: number,
  y: number,
  color = "#e1ddff",
  label = "",
): Shape {
  return {
    kind,
    id,
    x,
    y,
    color,
    label,
    w: 174,
    h: 106,
    angle: 0,
    ink: "#383653",
    weight: 2,
    points: [],
  };
}
export function demo(): Shape[] {
  const link = (a: string, b: string) => ({
    ...shape("arrow", a + b, 0, 0),
    a,
    b,
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ],
    ink: "#8076c5",
    weight: 3,
  });
  return [
    link("plan", "test"),
    link("test", "start"),
    link("test", "revise"),
    {
      ...shape("note", "plan", 560, 120, "#ffe58f", "ایده‌های تیم"),
      angle: 5,
      h: 145,
    },
    {
      ...shape("diamond", "test", 288, 110, "#dfd7ff", "آماده است؟"),
      w: 188,
      h: 165,
    },
    { ...shape("oval", "start", 22, 140, "#a4efda", "انتشار نسخه"), h: 100 },
    { ...shape("rect", "revise", 295, 356, "#ffd3de", "بازبینی طرح"), h: 80 },
    {
      ...shape("text", "title", 228, 0, "#e1ddff", "از ایده تا انتشار"),
      w: 310,
      h: 70,
    },
  ];
}
export function parseBoard(raw: string): Shape[] {
  const data = JSON.parse(raw),
    items: Shape[] = data.items;
  const num = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1e7;
  const point = (p: Point) =>
    num(p.x) && num(p.y) && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
  if (
    data.version !== 1 ||
    !Array.isArray(items) ||
    items.length > 600 ||
    new Set(items.map((n) => n.id)).size !== items.length
  )
    throw Error();
  let count = 0;
  return items.map((n) => {
    const {
      kind,
      id,
      x,
      y,
      w,
      h,
      angle,
      ink,
      color,
      label,
      points,
      weight,
      a,
      b,
    } = n;
    if (
      typeof id !== "string" ||
      !id ||
      id.length > 80 ||
      !["rect", "oval", "diamond", "pen", "text", "note", "arrow"].includes(
        kind,
      ) ||
      ![x, y, w, h, angle, weight].every(num) ||
      w <= 0 ||
      h <= 0 ||
      weight < 1 ||
      weight > 12 ||
      typeof label !== "string" ||
      label.length > 400 ||
      ![ink, color].every(
        (c) => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c),
      ) ||
      !Array.isArray(points) ||
      !points.every(point) ||
      (count += points.length) > 100000 ||
      (kind === "arrow"
        ? points.length !== 2
        : kind === "pen"
          ? points.length < 2
          : points.length !== 0)
    )
      throw Error();
    for (const ref of [a, b])
      if (
        ref !== undefined &&
        (kind !== "arrow" ||
          !items.some((t) => t.id === ref && t.kind !== "arrow"))
      )
        throw Error();
    return {
      kind,
      id,
      x,
      y,
      w,
      h,
      angle,
      ink,
      color,
      label,
      points,
      weight,
      a,
      b,
    };
  });
}
