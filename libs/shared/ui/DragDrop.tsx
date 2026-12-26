import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from "react";
import {
  moveItem,
  type DragItem,
  type DragList,
  type DropTarget,
} from "./moveItem";
export type { DragItem, DragList, DropTarget } from "./moveItem";

function DragHandleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="size-5"
    >
      {[4, 10, 16].map((y) => (
        <g key={y}>
          <circle cx="7" cy={y} r="1.6" />
          <circle cx="13" cy={y} r="1.6" />
        </g>
      ))}
    </svg>
  );
}

function DropIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M10 2v11m-5-5 5 5 5-5M3 17h14" />
    </svg>
  );
}

export type DragDropProps<T extends DragItem> = {
  lists: DragList<T>[];
  onChange: (lists: DragList<T>[]) => void;
  renderItem?: (item: T, list: DragList<T>, floating: boolean) => ReactNode;
  renderHeader?: (list: DragList<T>) => ReactNode;
};

export function DragDrop<T extends DragItem>({
  lists,
  onChange,
  renderItem,
  renderHeader,
}: DragDropProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const pointer = useRef<{
    id: number;
    item: T;
    width: number;
    height: number;
    list: DragList<T>;
    x: number;
    y: number;
    dragging: boolean;
  } | null>(null);
  const [preview, show] = useState<{
    item: T;
    width: number;
    height: number;
    list: DragList<T>;
    x: number;
    y: number;
    target?: DropTarget;
  }>();
  const [selected, select] = useState<T>();
  const [message, announce] = useState("");

  function clear() {
    pointer.current = null;
    show(undefined);
    select(undefined);
  }
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") clear();
    }
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", clear);
    };
  }, []);

  function locate(x: number, y: number): DropTarget | undefined {
    const list = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-drop-list]");
    if (!list || !root.current?.contains(list)) return;
    const cards = [
      ...list.querySelectorAll<HTMLElement>(":scope > [data-move-card]"),
    ];
    const index = cards.findIndex((card) => {
      const box = card.getBoundingClientRect();
      return y < box.top + box.height / 2;
    });
    return {
      listId: list.dataset.dropList!,
      index: index < 0 ? cards.length : index,
    };
  }
  function commit(item: T, target?: DropTarget) {
    clear();
    if (!target) return;
    const next = moveItem(lists, item.id, target);
    if (next === lists) return;
    onChange(next);
    announce(
      `${item.title} به ${next.find((list) => list.id === target.listId)?.title} منتقل شد.`,
    );
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLButtonElement>(
          `[data-handle="${CSS.escape(item.id)}"]`,
        )
        ?.focus({ preventScroll: true }),
    );
  }
  function start(e: PointerEvent<HTMLDivElement>, item: T, list: DragList<T>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      (e.target as Element).closest(
        "a,input,textarea,select,button:not([data-handle])",
      )
    )
      return;
    const handle = (e.target as Element).closest("button");
    (handle ?? e.currentTarget).setPointerCapture(e.pointerId);
    pointer.current = {
      id: e.pointerId,
      item,
      x: e.clientX,
      y: e.clientY,
      dragging: false,
      width: e.currentTarget.offsetWidth,
      height: e.currentTarget.offsetHeight,
      list,
    };
  }
  function move(e: PointerEvent) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const { clientX: x, clientY: y } = e;
    if (!p.dragging && Math.hypot(p.x - x, p.y - y) < 5) return;
    p.dragging = true;
    select(undefined);
    if (y < 48 || y > window.innerHeight - 48)
      window.scrollBy(0, y < 48 ? -16 : 16);
    show({ ...p, x, y, target: locate(x, y) });
  }
  function end(e: PointerEvent) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    pointer.current = null;
    if (p.dragging) commit(p.item, locate(e.clientX, e.clientY));
    else if ((e.target as Element).closest("[data-handle]"))
      select(selected?.id === p.item.id ? undefined : p.item);
  }
  return (
    <div
      ref={root}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={clear}
      className="grid gap-4 items-stretch [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))]"
    >
      {lists.map((list, i) => {
        const target =
          preview?.target?.listId === list.id
            ? preview.target.index
            : undefined;
        const slot = preview && target !== undefined && (
          <div
            aria-hidden
            className="mb-3 grid place-content-center justify-items-center gap-2 rounded-2xl border-2 border-dashed border-(--accent) text-(--accent) bg-(--surface)/70 shadow-inner"
            style={{
              height: preview.height,
              backgroundImage:
                "radial-gradient(color-mix(in srgb,var(--accent) 16%, transparent) 1px, transparent 1px)",
              backgroundSize: "12px 12px",
            }}
          >
            <span className="grid size-9 place-items-center rounded-full bg-(--tint)">
              <DropIcon />
            </span>
            <strong className="text-sm">رها کردن در {list.title}</strong>
          </div>
        );
        return (
          <div
            key={list.id}
            data-drop-list={list.id}
            role="group"
            aria-label={list.title}
            className={`min-w-0 rounded-3xl border p-3 transition-colors ${target !== undefined ? "border-(--accent) bg-(--tint)" : "border-(--line) bg-(--soft)"}`}
          >
            <div className="flex items-center gap-2 px-2 py-2 mb-2">
              <span
                className={`size-2.5 rounded-full ${["bg-sky-500", "bg-violet-500", "bg-emerald-500"][i % 3]}`}
              />
              <strong>{list.title}</strong>
              <span className="rounded-full bg-(--surface) px-2 text-sm text-(--muted)">
                {list.items.length.toLocaleString("fa")}
              </span>
              <div className="ms-auto">{renderHeader?.(list)}</div>
            </div>
            {list.items.map((item, index) => (
              <Fragment key={item.id}>
                {target === index && slot}
                <div
                  data-move-card={item.id}
                  onPointerDown={(e) => start(e, item, list)}
                  className={`relative flex items-start gap-1 mb-3 rounded-2xl bg-(--surface) p-3 shadow-sm cursor-grab select-none border ${selected?.id === item.id ? "border-(--accent)" : "border-(--line)"} ${preview?.item.id === item.id ? "opacity-40" : ""}`}
                >
                  <button
                    type="button"
                    className="touch-none cursor-grab text-(--muted)"
                    data-handle={item.id}
                    aria-label={`جابجایی ${item.title}`}
                    aria-pressed={selected?.id === item.id}
                    onClick={(e) => {
                      if (e.detail === 0)
                        select(selected?.id === item.id ? undefined : item);
                    }}
                  >
                    <DragHandleIcon />
                  </button>
                  <div className="flex-1 min-w-0 py-1 wrap-anywhere">
                    {renderItem ? renderItem(item, list, false) : item.title}
                  </div>
                </div>
              </Fragment>
            ))}
            {target === list.items.length && slot}
            {selected ? (
              <button
                type="button"
                className="w-full bg-(--surface) text-(--accent)"
                onClick={() =>
                  commit(selected, {
                    listId: list.id,
                    index: list.items.length,
                  })
                }
              >
                <DropIcon />
                انتقال به {list.title}
              </button>
            ) : (
              !list.items.length &&
              target === undefined && (
                <div className="text-center rounded-xl border border-dashed border-(--rz-border) p-6 text-sm text-(--muted)">
                  اینجا رها کنید
                </div>
              )
            )}
          </div>
        );
      })}
      {preview && (
        <div
          aria-hidden
          inert
          className="fixed z-50 flex items-start gap-1 pointer-events-none -rotate-2 rounded-2xl border-2 border-(--accent) bg-(--surface) text-(--ink) shadow-2xl p-3 overflow-hidden"
          style={{
            width: Math.min(preview.width, window.innerWidth - 20),
            maxHeight: "45vh",
            left: Math.max(
              10,
              Math.min(
                preview.x + 26 + preview.width < window.innerWidth
                  ? preview.x + 26
                  : preview.x - preview.width - 26,
                window.innerWidth - preview.width - 10,
              ),
            ),
            top: Math.max(
              10,
              Math.min(
                preview.y - 48,
                window.innerHeight -
                  Math.min(preview.height, window.innerHeight * 0.45) -
                  12,
              ),
            ),
          }}
        >
          <span className="p-2 text-(--accent)">
            <DragHandleIcon />
          </span>
          <div className="flex-1 min-w-0 wrap-anywhere py-1">
            {renderItem
              ? renderItem(preview.item, preview.list, true)
              : preview.item.title}
          </div>
        </div>
      )}
      <span className="sr-only" role="status">
        {selected ? `برای ${selected.title} مقصد انتخاب کنید.` : message}
      </span>
    </div>
  );
}
