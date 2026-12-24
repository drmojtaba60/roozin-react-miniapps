import { useEffect, useRef, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import type { Size } from "./actions";
import { cx } from "./core";

export type SpinProps = {
  spinning?: boolean;
  fullscreen?: boolean;
  delay?: number;
  size?: Size;
  label?: string;
  indicator?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** پنجرهٔ بومی، فوکوس و تعامل با بخش‌های پشت پوشش تمام‌صفحه را محدود می‌کند. */
function Screen({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="rx-screen"
      aria-label={label}
      onCancel={(e) => e.preventDefault()}
    >
      {children}
    </dialog>
  );
}

/** تا پایان تأخیر فقط نمایش نشانگر را عقب می‌اندازیم. داده‌های در حال تغییر از ابتدا غیرفعال‌اند. */
export function Spin({
  spinning = true,
  fullscreen = false,
  delay = 0,
  size = "md",
  label = "در حال بارگذاری…",
  indicator,
  children,
  className,
}: SpinProps) {
  const [elapsed, set] = useState(false);
  useEffect(() => {
    if (!spinning || delay <= 0) {
      set(false);
      return;
    }
    const timer = setTimeout(() => set(true), delay);
    return () => clearTimeout(timer);
  }, [spinning, delay]);
  const visible = spinning && (delay <= 0 || elapsed);
  const status = (
    <div role="status" className="rx-spin-label" data-size={size}>
      <span aria-hidden>
        {indicator ?? <LoaderCircle className="motion-safe:animate-spin" />}
      </span>
      {label}
    </div>
  );
  return (
    <div className={cx("rx-spin", className)}>
      {children != null && (
        <div aria-busy={spinning} inert={spinning}>
          {children}
        </div>
      )}
      {visible &&
        (fullscreen ? (
          <Screen label={label}>{status}</Screen>
        ) : children != null ? (
          <div className="rx-cover">{status}</div>
        ) : (
          status
        ))}
    </div>
  );
}
