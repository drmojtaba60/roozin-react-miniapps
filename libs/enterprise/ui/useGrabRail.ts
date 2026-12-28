import { useRef, type PointerEvent } from "react";

// Paged rails use the same release threshold for touch, mouse and pen.
export function useGrabRail() {
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    scroll: number;
    active: boolean;
  } | null>(null);
  const suppress = useRef(false);
  function end(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    drag.current = null;
    const el = e.currentTarget;
    el.removeAttribute("data-grabbing");
    if (!start.active) return;
    suppress.current = true;
    if (el.hasAttribute("data-page-snap")) {
      const dx = e.type === "pointerup" ? e.clientX - start.x : 0;
      const width = el.children[0].getBoundingClientRect().width + 16;
      const next =
        Math.abs(dx) > 32
          ? start.scroll -
            Math.sign(dx) *
              Math.max(1, Math.round(Math.abs(dx) / width)) *
              width
          : start.scroll;
      el.scrollTo({
        left: next,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
  }
  return {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      suppress.current = false;
      if (!e.isPrimary || e.button !== 0) return;
      const el = e.currentTarget;
      if (e.pointerType === "touch" && !el.hasAttribute("data-page-snap"))
        return;
      if (el.scrollWidth <= el.clientWidth) return;
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scroll: el.scrollLeft,
        active: false,
      };
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const start = drag.current;
      if (!start || start.id !== e.pointerId || !e.buttons) return;
      const dx = e.clientX - start.x;
      if (
        !start.active &&
        Math.abs(dx) < Math.max(4, Math.abs(e.clientY - start.y))
      )
        return;
      const el = e.currentTarget;
      if (!start.active) {
        el.setPointerCapture(e.pointerId);
        el.setAttribute("data-grabbing", "");
        start.active = true;
      }
      el.scrollLeft = start.scroll - dx;
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture(e: PointerEvent<HTMLDivElement>) {
      if (e.target === e.currentTarget) end(e);
    },
    onClickCapture(e: React.MouseEvent) {
      if (suppress.current && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        suppress.current = false;
      }
    },
  };
}
