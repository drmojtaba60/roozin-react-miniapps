import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  UserRoundPlus,
  Users,
} from "lucide-react";
import type { Project } from "../../data/team";
import type { Scope } from "../../data/memberApi";
import { api } from "../../data/http";
import "./members.css";

type Gesture = {
  pointer: number;
  start: number;
  scroll: number;
  from: number;
  version: number;
  x: number;
  y: number;
  active: boolean;
};
const fa = (n: number) => n.toLocaleString("fa");
export function MemberRail({
  project: p,
  actor,
  scope,
  busy,
  manage,
  reorder,
}: {
  project: Project;
  actor: number;
  scope: Scope;
  busy: boolean;
  manage: () => void;
  reorder: (member: number, position: number) => void;
}) {
  const rail = useRef<HTMLDivElement>(null),
    gesture = useRef<Gesture | null>(null);
  const [edges, setEdges] = useState({ first: true, last: true }),
    [drag, show] = useState<{
      from: number;
      to: number;
      x: number;
      y: number;
    }>();
  const canSort = p.manage && p.members.length > 1;
  useEffect(() => {
    const el = rail.current!;
    function measure() {
      const offset = Math.abs(el.scrollLeft);
      setEdges({
        first: offset < 2,
        last: offset + el.clientWidth >= el.scrollWidth - 2,
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [p.members.length]);
  useEffect(() => {
    gesture.current = null;
    show(undefined);
  }, [p.version]);
  function position(x: number, y: number) {
    const el = rail.current!,
      bounds = el.getBoundingClientRect();
    if (
      x < bounds.left ||
      x > bounds.right ||
      y < bounds.top ||
      y > bounds.bottom
    )
      return -1;
    const card = el.firstElementChild!.getBoundingClientRect();
    const step = card.width + 12;
    return Math.min(
      el.childElementCount - 1,
      Math.max(0, Math.floor((card.right - x + 6) / step)),
    );
  }
  const sorting = !!drag;
  useEffect(() => {
    if (!sorting) return;
    const timer = setInterval(() => {
      const g = gesture.current,
        el = rail.current;
      if (!g || !el) return;
      const b = el.getBoundingClientRect();
      if (position(g.x, g.y) < 0) return;
      const delta = g.x < b.left + 32 ? -12 : g.x > b.right - 32 ? 12 : 0;
      if (delta) {
        el.scrollLeft += delta;
        show({ from: g.from, to: position(g.x, g.y), x: g.x, y: g.y });
      }
    }, 24);
    return () => clearInterval(timer);
  }, [sorting]);
  function start(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary || gesture.current) return;
    const grip = (e.target as Element).closest<HTMLElement>("[data-grip]");
    if (!grip && e.pointerType !== "mouse") return;
    if (grip && (busy || !canSort)) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    gesture.current = {
      pointer: e.pointerId,
      start: e.clientX,
      scroll: el.scrollLeft,
      from: grip ? Number(grip.dataset.grip) : -1,
      version: p.version,
      x: e.clientX,
      y: e.clientY,
      active: false,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    g.x = e.clientX;
    g.y = e.clientY;
    if (!g.active && Math.abs(g.x - g.start) < 4) return;
    g.active = true;
    if (g.from < 0) e.currentTarget.scrollLeft = g.scroll + g.start - g.x;
    else show({ from: g.from, to: position(g.x, g.y), x: g.x, y: g.y });
  }
  function clear() {
    gesture.current = null;
    show(undefined);
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    clear();
    if (!g.active || g.from < 0 || g.version !== p.version || busy) return;
    const to = position(e.clientX, e.clientY);
    if (to >= 0 && to !== g.from) reorder(p.members[g.from].id, to);
  }
  function scroll(direction: number) {
    const el = rail.current!;
    el.scrollBy({
      left:
        direction * (el.firstElementChild!.getBoundingClientRect().width + 12),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const counts = new Map<number, number>();
  for (const { data } of p.tasks)
    if (data.assignee && data.stage !== "done")
      counts.set(data.assignee, (counts.get(data.assignee) ?? 0) + 1);
  return (
    <section className="memberRail" aria-label="اعضای پروژه">
      <div className="railTitle">
        <Users />
        <strong>اعضای تیم</strong>
        <small>{fa(p.members.length)} نفر</small>
        {p.manage && (
          <button onClick={manage}>
            <UserRoundPlus /> مدیریت اعضا
          </button>
        )}
        {!(edges.first && edges.last) && (
          <>
            <button
              aria-label="عضو قبلی"
              disabled={edges.first}
              onClick={() => scroll(1)}
            >
              <ChevronRight />
            </button>
            <button
              aria-label="عضو بعدی"
              disabled={edges.last}
              onClick={() => scroll(-1)}
            >
              <ChevronLeft />
            </button>
          </>
        )}
      </div>
      <div
        className="railTrack"
        ref={rail}
        role="list"
        aria-label="کارت‌های اعضای تیم"
        tabIndex={0}
        data-sorting={sorting}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={clear}
        onLostPointerCapture={clear}
        onKeyDown={(e) => {
          if (e.key === "Escape") clear();
        }}
      >
        {p.members.map((m, i) => (
          <div
            role="listitem"
            key={m.id}
            className="railMember"
            data-owner={m.id === p.owner}
            data-from={drag?.from === i}
            data-target={drag?.to === i && drag.from !== i}
          >
            <span className="railAvatar">
              {m.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
              {m.avatarVersion && (
                <img
                  key={m.avatarVersion}
                  alt=""
                  draggable={false}
                  src={
                    api +
                    scope +
                    "/projects/" +
                    p.id +
                    "/members/" +
                    m.id +
                    "/avatar?v=" +
                    m.avatarVersion
                  }
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              )}
            </span>
            <div>
              <strong title={m.name}>{m.name}</strong>
              <small>
                {p.owner === m.id ? "مالک پروژه" : "عضو تیم"}
                {actor === m.id && " · شما"}
              </small>
            </div>
            {canSort && (
              <button
                data-grip={i}
                disabled={busy}
                title="برای تغییر ترتیب بکشید یا از کلیدهای جهت استفاده کنید"
                aria-label={"جابجایی " + m.name}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                  e.preventDefault();
                  const dest = i + (e.key === "ArrowLeft" ? 1 : -1);
                  if (dest >= 0 && dest < p.members.length && !busy)
                    reorder(m.id, dest);
                }}
              >
                <GripVertical />
              </button>
            )}
            <span className="railCount">
              {fa(counts.get(m.id) ?? 0)} تسک باز
            </span>
            {drag?.to === i && drag.from !== i && <b>جایگاه {fa(i + 1)}</b>}
          </div>
        ))}
      </div>
      {canSort && (
        <small>
          برای تغییر ترتیب، دستگیرهٔ کارت را بکشید یا روی آن از کلیدهای جهت چپ و
          راست استفاده کنید.
        </small>
      )}
      {drag && p.members[drag.from] && (
        <div className="railGhost" style={{ left: drag.x, top: drag.y }}>
          {p.members[drag.from].name}
        </div>
      )}
    </section>
  );
}
