import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { Button } from "./actions";
export type TourStep = {
  title: string;
  description: ReactNode;
  target: () => HTMLElement | null;
};
/** در هر مرحله مختصات را از نمای جاری می‌خوانیم تا جابه‌جایی صفحه و تغییر عرض، کادر راهنما را از هدف جدا نکند. */
export function Tour({
  steps,
  onClose,
  onFinish,
}: {
  steps: readonly TourStep[];
  onClose: () => void;
  onFinish?: () => void;
}) {
  const [index, move] = useState(0),
    [spot, highlight] = useState<DOMRect>(),
    [pos, place] = useState({ top: 12, left: 12 });
  const step = steps[index],
    panel = useRef<HTMLDivElement>(null);
  const [opener] = useState(() =>
    typeof document === "undefined" ? null : document.activeElement,
  );
  useLayoutEffect(() => {
    if (!step) return;
    const target = step.target();
    target?.scrollIntoView({ block: "center", behavior: "instant" });
    function update() {
      const rect = target?.getBoundingClientRect();
      const w = panel.current?.offsetWidth ?? 320,
        h = panel.current?.offsetHeight ?? 190;
      highlight(rect);
      const top = rect
        ? rect.bottom + h + 28 < innerHeight
          ? rect.bottom + 14
          : rect.top - h - 14
        : (innerHeight - h) / 2;
      place({
        top: Math.max(12, Math.min(top, innerHeight - h - 12)),
        left: Math.max(
          12,
          Math.min(
            (rect ? rect.left + rect.width / 2 : innerWidth / 2) - w / 2,
            innerWidth - w - 12,
          ),
        ),
      });
    }
    update();
    const observer = new ResizeObserver(update);
    if (target) observer.observe(target);
    if (panel.current) observer.observe(panel.current);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step]);
  if (!step) return null;
  const last = index === steps.length - 1;
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="ru-shade">
          {spot && (
            <div
              className="ru-spot"
              style={{
                left: spot.left - 5,
                top: spot.top - 5,
                width: spot.width + 10,
                height: spot.height + 10,
              }}
            />
          )}
        </Dialog.Overlay>
        <Dialog.Content
          ref={panel}
          className="ru-tour rz-card"
          style={pos}
          onCloseAutoFocus={(e) => {
            if (opener instanceof HTMLElement) {
              e.preventDefault();
              opener.focus();
            }
          }}
        >
          <div aria-live="polite">
            <small>
              مرحلهٔ {(index + 1).toLocaleString("fa")} از{" "}
              {steps.length.toLocaleString("fa")}
            </small>
            <Dialog.Title>{step.title}</Dialog.Title>
            <Dialog.Description>{step.description}</Dialog.Description>
          </div>
          <div className="flex gap-1 flex-wrap">
            <Button size="sm" variant="ghost" onClick={onClose}>
              خروج
            </Button>
            <Button
              size="sm"
              disabled={!index}
              variant="outline"
              onClick={() => move(index - 1)}
            >
              قبلی
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (last) {
                  onFinish?.();
                  onClose();
                } else move(index + 1);
              }}
            >
              {last ? "پایان" : "بعدی"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
