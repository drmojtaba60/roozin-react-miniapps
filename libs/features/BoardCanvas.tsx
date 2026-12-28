import {
  useRef,
  useState,
  useLayoutEffect,
  type RefObject,
  type PointerEvent,
} from "react";
import { Art } from "./BoardArt";
import {
  shape,
  zoomAt,
  center,
  distance,
  bounds,
  frame,
  rotate,
  stroke,
  without,
  type Point,
  type Box,
  type Shape,
  type Tool,
} from "../shared/whiteboard";
export type View = Point & { z: number };
type Mode = Tool | "move" | "rotate" | "scale" | "group" | "pinch";
type Gesture = {
  mode: Mode;
  start: Point;
  view: View;
  items: Shape[];
  ids: string[];
  points: Point[];
  node?: Shape;
  box?: Box;
  span?: number;
};
type Props = {
  items: Shape[];
  ids: string[];
  tool: Tool;
  color: string;
  ink: string;
  weight: number;
  view: View;
  svg: RefObject<SVGSVGElement | null>;
  grid: boolean;
  multi: boolean;
  select: (ids: string[]) => void;
  commit: (list: Shape[]) => void;
  setView: (v: View) => void;
  choose: (t: Tool) => void;
  edit: (n: Shape) => void;
};
const world = (p: Point, v: View) => ({
  x: (p.x - v.x) / v.z,
  y: (p.y - v.y) / v.z,
});
export function fit(svg: SVGSVGElement, items: Shape[]) {
  const b = frame(items),
    c = center(b);
  const z = items.length
    ? Math.max(
        0.08,
        Math.min(
          1.45,
          (svg.clientWidth - 64) / b.w,
          (svg.clientHeight - 85) / b.h,
        ),
      )
    : 1;
  return {
    z,
    x: svg.clientWidth / 2 - c.x * z,
    y: svg.clientHeight / 2 - c.y * z,
  };
}
export function BoardCanvas({
  items,
  ids,
  tool,
  view,
  svg,
  color,
  ink,
  weight,
  grid,
  multi,
  select,
  commit,
  setView,
  choose,
  edit,
}: Props) {
  const touches = useRef(new Map<number, Point>()).current;
  const gesture = useRef<Gesture | null>(null);
  const [draft, paint] = useState<Shape[]>(),
    [area, mark] = useState<Box>();
  const shown = draft ?? items;
  const selected = shown.filter((n) => ids.includes(n.id));
  const box = frame(selected, shown);
  const z = view.z;
  useLayoutEffect(() => {
    const el = svg.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (!gesture.current)
        setView(
          zoomAt(
            view,
            { x: e.clientX - r.left, y: e.clientY - r.top },
            view.z * Math.exp(-e.deltaY * 0.0015),
          ),
        );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [view]);
  function screen(e: PointerEvent) {
    const r = svg.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function hit(e: PointerEvent, skip?: string) {
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const id = el.closest("[data-node]")?.getAttribute("data-node");
      if (id && id !== skip) return items.find((n) => n.id === id);
    }
  }
  function reset() {
    gesture.current = null;
    paint(undefined);
    mark(undefined);
    touches.clear();
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button > 1) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    const p = screen(e),
      start = world(p, view);
    e.currentTarget.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, p);
    const g: Gesture = {
      mode: e.button === 1 ? "pan" : tool,
      start,
      view,
      items,
      ids,
      points: [start],
    };
    gesture.current = g;
    if (touches.size >= 2) {
      const [a, b] = [...touches.values()];
      g.mode = "pinch";
      g.span = Math.max(1, distance(a, b));
      g.start = world(center(bounds([a, b])), view);
      paint(undefined);
      mark(undefined);
      return;
    }
    if (tool === "pan" || e.button === 1) return;
    const target = hit(e);
    const handle = (e.target as Element).getAttribute("data-handle");
    if (tool === "select") {
      if (handle) {
        g.mode = handle === "rotate" ? "rotate" : "scale";
        g.box = box;
        return;
      }
      if (target) {
        if (e.shiftKey || multi) {
          select(
            ids.includes(target.id)
              ? ids.filter((id) => id !== target.id)
              : [...ids, target.id],
          );
          gesture.current = null;
          return;
        }
        g.ids = ids.includes(target.id) ? ids : [target.id];
        select(g.ids);
        g.mode = "move";
      } else {
        g.mode = "group";
        g.ids = e.shiftKey ? ids : [];
        select(g.ids);
      }
      return;
    }
    if (tool === "erase") {
      if (target) paint(without(items, [target.id]));
      return;
    }
    const node = {
      ...shape(tool, crypto.randomUUID(), start.x, start.y, color),
      ink,
      weight,
    };
    if (tool === "note" || tool === "text") {
      node.h = tool === "note" ? 146 : 64;
      node.w = tool === "note" ? 164 : 225;
      node.x -= node.w / 2;
      node.y -= node.h / 2;
      edit(node);
      gesture.current = null;
      return;
    }
    if (tool === "arrow" && target && target.kind !== "arrow")
      node.a = target.id;
    g.node = node;
  }
  function move(e: PointerEvent) {
    const g = gesture.current;
    if (!g || !touches.has(e.pointerId)) return;
    const p = screen(e);
    touches.set(e.pointerId, p);
    if (g.mode === "pinch") {
      const [a, b] = [...touches.values()];
      if (!b) return;
      const mid = center(bounds([a, b])),
        scale = Math.min(
          6,
          Math.max(0.08, (g.view.z * distance(a, b)) / g.span!),
        );
      setView({
        x: mid.x - g.start.x * scale,
        y: mid.y - g.start.y * scale,
        z: scale,
      });
      return;
    }
    const at = world(p, g.view),
      dx = at.x - g.start.x,
      dy = at.y - g.start.y;
    if (g.mode === "pan") {
      setView({ ...g.view, x: g.view.x + dx * z, y: g.view.y + dy * z });
      return;
    }
    if (g.mode === "erase") {
      const n = hit(e);
      if (n) paint((list) => without(list ?? items, [n.id]));
      return;
    }
    const region = bounds([g.start, at]);
    if (g.mode === "group") {
      mark(region);
      const matches = items
        .filter((n) => {
          const b = frame([n], items);
          return (
            b.x <= region.x + region.w &&
            b.y <= region.y + region.h &&
            b.x + b.w >= region.x &&
            b.y + b.h >= region.y
          );
        })
        .map((n) => n.id);
      select([...new Set([...g.ids, ...matches])]);
      return;
    }
    if (g.node) {
      const n = g.node;
      if (n.kind === "pen") {
        if (distance(at, g.points.at(-1)!) * z < 1) return;
        g.points.push(at);
        paint([...items, { ...n, ...stroke(g.points) }]);
      } else if (n.kind === "arrow") {
        const dest = hit(e, n.id);
        paint([
          ...items,
          {
            ...n,
            ...stroke([g.start, at]),
            b:
              dest && dest.id !== n.a && dest.kind !== "arrow"
                ? dest.id
                : undefined,
          },
        ]);
      } else paint([...items, { ...n, ...region }]);
      return;
    }
    const base = g.box ?? region,
      c = center(base);
    const angle =
      ((Math.atan2(at.y - c.y, at.x - c.x) -
        Math.atan2(g.start.y - c.y, g.start.x - c.x)) *
        180) /
      Math.PI;
    const sx = Math.max(0.08, (base.w + dx) / base.w),
      sy = Math.max(0.08, (base.h + dy) / base.h);
    paint(
      g.items.map((n) => {
        if (!g.ids.includes(n.id)) return n;
        if (g.mode === "rotate") {
          const nc = rotate(center(n), c, angle);
          return {
            ...n,
            x: nc.x - n.w / 2,
            y: nc.y - n.h / 2,
            angle: n.angle + angle,
          };
        }
        if (g.mode === "scale") {
          const uniform = Math.max(
            0.08,
            distance(base, at) / distance(base, g.start),
          );
          const x = n.angle ? uniform : sx,
            y = n.angle ? uniform : sy;
          return {
            ...n,
            x: base.x + (n.x - base.x) * x,
            y: base.y + (n.y - base.y) * y,
            w: n.w * x,
            h: n.h * y,
          };
        }
        return { ...n, x: n.x + dx, y: n.y + dy };
      }),
    );
  }
  function up(e: PointerEvent) {
    const g = gesture.current;
    if (!touches.has(e.pointerId)) return;
    if (g && draft) {
      if (
        !g.node ||
        distance(screen(e), {
          x: g.start.x * z + view.x,
          y: g.start.y * z + view.y,
        }) > 3 ||
        g.mode === "pen"
      ) {
        commit(draft);
        if (g.node && g.mode !== "pen") {
          select([g.node.id]);
          choose("select");
        }
      }
    }
    reset();
  }
  const r = 7 / z;
  return (
    <svg
      ref={svg}
      className={"wbSurface " + tool}
      tabIndex={0}
      aria-label="بوم طراحی"
      style={
        grid
          ? {
              backgroundPosition: view.x + "px " + view.y + "px",
              backgroundSize:
                Math.max(9, 24 * z) + "px " + Math.max(9, 24 * z) + "px",
            }
          : { backgroundImage: "none" }
      }
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={reset}
      onKeyDown={(e) => {
        if (e.key === "Escape") reset();
      }}
      onDoubleClick={(e) => {
        const id = (e.target as Element)
          .closest("[data-node]")
          ?.getAttribute("data-node");
        const n = items.find((n) => n.id === id);
        if (n && !["arrow", "pen"].includes(n.kind)) edit(n);
      }}
    >
      <g
        transform={"translate(" + view.x + " " + view.y + ") scale(" + z + ")"}
      >
        <Art items={shown} />
        {area && (
          <rect
            x={area.x}
            y={area.y}
            width={area.w}
            height={area.h}
            fill="#7857f423"
            stroke="#7552ed"
            strokeWidth={1 / z}
          />
        )}
        {tool === "select" && selected.length > 0 && (
          <g stroke="#7454eb" strokeWidth={1.6 / z} fill="white">
            <rect
              x={box.x - r}
              y={box.y - r}
              width={box.w + 2 * r}
              height={box.h + 2 * r}
              fill="none"
              strokeDasharray={5 / z}
              pointerEvents="none"
            />
            {!(
              selected.length === 1 &&
              selected[0].kind === "arrow" &&
              (selected[0].a || selected[0].b)
            ) && (
              <>
                <path
                  d={"M " + center(box).x + " " + (box.y - r) + " v " + -3 * r}
                />
                <circle
                  data-handle="rotate"
                  cx={center(box).x}
                  cy={box.y - 4 * r}
                  r={r * 1.35}
                  style={{ cursor: "grab" }}
                />
                <rect
                  data-handle="scale"
                  x={box.x + box.w}
                  y={box.y + box.h}
                  width={2.4 * r}
                  height={2.4 * r}
                  rx={r / 2}
                  style={{ cursor: "nwse-resize" }}
                />
              </>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
