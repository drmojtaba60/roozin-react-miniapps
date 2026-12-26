import {
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type PointerEvent,
} from "react";

export type NativeModalProps = {
  title: string;
  children: ReactNode;
  close: () => void;
  description?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  drawer?: boolean;
  placement?: "left" | "right" | "top" | "bottom";
  dismissible?: boolean;
  closeOnEscape?: boolean;
  initialFocus?: "content" | "close" | "primary" | "cancel";
  tone?: "brand" | "danger" | "success";
  dir?: "rtl" | "ltr";
};

const sizes = {
  sm: "!max-w-sm",
  md: "!max-w-lg",
  lg: "!max-w-2xl",
  xl: "!max-w-4xl",
};
const sides = {
  left: "!inset-y-0 !left-0 !right-auto !h-dvh !max-h-dvh !rounded-s-none",
  right: "!inset-y-0 !right-0 !left-auto !h-dvh !max-h-dvh",
  top: "!inset-x-0 !top-0 !bottom-auto !max-w-none !w-full !rounded-t-none",
  bottom: "!inset-x-0 !bottom-0 !top-auto !max-w-none !w-full !rounded-b-none",
};
const accents = {
  brand: "from-indigo-500 to-violet-500",
  success: "from-teal-500 to-emerald-500",
  danger: "from-rose-600 to-orange-400",
};
let locks = 0;
let savedOverflow = "";

function outside(e: PointerEvent<HTMLDialogElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  return (
    e.target === e.currentTarget &&
    (e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom)
  );
}

export function NativeModal({
  title,
  children,
  close,
  description,
  footer,
  size = "md",
  drawer = false,
  placement = "left",
  dismissible = false,
  closeOnEscape = true,
  initialFocus = "content",
  tone = "brand",
  dir = "rtl",
}: NativeModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId(),
    descriptionId = useId();
  const outsidePointer = useRef<number | null>(null);
  const focus = useRef(initialFocus);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    if (locks++ === 0) {
      savedOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
    const selector =
      focus.current === "content"
        ? "[data-modal-body] :is(input:not([type=hidden]),textarea,select,button,[tabindex='0']):not(:disabled)"
        : `[data-focus="${focus.current}"]`;
    dialog.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (--locks === 0)
        document.documentElement.style.overflow = savedOverflow;
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      dir={dir}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (closeOnEscape) close();
      }}
      onClose={(e) => {
        if (!e.currentTarget.open) close();
      }}
      onPointerDown={(e) => {
        outsidePointer.current = outside(e) ? e.pointerId : null;
      }}
      onPointerUp={(e) => {
        const dismiss =
          dismissible && outsidePointer.current === e.pointerId && outside(e);
        outsidePointer.current = null;
        if (dismiss) close();
      }}
      className={`!fixed !p-0 !border-0 !bg-(--surface) !text-(--ink) !overflow-hidden !shadow-2xl open:flex open:flex-col backdrop:!bg-slate-950/55 backdrop:!backdrop-blur-sm !w-[min(94vw,100%)] ${drawer ? "!m-0 " + sides[placement] : "!m-auto !rounded-3xl"} ${drawer && (placement === "top" || placement === "bottom") ? "!max-h-[92dvh]" : sizes[size]} ${!drawer ? "!max-h-[90dvh]" : ""}`}
    >
      <div
        aria-hidden
        className={`h-1.5 shrink-0 bg-linear-to-l ${accents[tone]}`}
      />
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-(--line)">
        <h2 id={titleId} className="min-w-0 wrap-anywhere !text-lg">
          {title}
        </h2>
        <button
          type="button"
          aria-label="بستن"
          data-focus="close"
          className="!rounded-full bg-(--soft) text-(--muted) shrink-0"
          onClick={close}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M6 18 18 6" />
          </svg>
        </button>
      </div>
      <div
        data-modal-body
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 wrap-anywhere"
      >
        {description && (
          <div id={descriptionId} className="text-sm text-(--muted) mb-4">
            {description}
          </div>
        )}
        {children}
      </div>
      {footer && (
        <div className="flex flex-wrap gap-2 justify-end border-t border-(--line) p-4 bg-(--soft)">
          {footer}
        </div>
      )}
    </dialog>
  );
}
