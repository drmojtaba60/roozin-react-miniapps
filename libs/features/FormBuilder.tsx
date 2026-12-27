import { useState, useRef, type CSSProperties, type PointerEvent } from "react";
import {
  Type,
  AlignRight,
  Phone,
  Mail,
  Hash,
  CalendarDays,
  List,
  CheckSquare,
  CircleDot,
  Star,
  Heading,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Undo2,
  Redo2,
  Eye,
  Pencil,
  Plus,
  Download,
  Upload,
  Save,
  Settings2,
  Workflow,
  FolderOpen,
  PanelsTopLeft,
} from "lucide-react";
import {
  schema,
  sample,
  labels,
  kinds,
  make,
  place,
  discard,
  dependencyOK,
  type Field,
  type Design,
} from "../shared/forms/builder";
import { collection, canEdit } from "../shared/storage";
import { NativeModal } from "../shared/ui/NativeModal";
import { Control, Inspector, Preview } from "./FormFields";
import "./forms.css";
const useForms = collection<Design>("roozin-forms", schema);
const icons = {
  text: Type,
  long: AlignRight,
  phone: Phone,
  email: Mail,
  number: Hash,
  date: CalendarDays,
  select: List,
  check: CheckSquare,
  radio: CircleDot,
  rating: Star,
  heading: Heading,
};
const uid = () => crypto.randomUUID();
type Gesture = { x: number; y: number; pointer: number; item: Field };
export default function FormBuilder() {
  const { items, storage, save, remove } = useForms();
  const [b, set] = useState(sample),
    [past, back] = useState<Design[]>([]),
    [future, ahead] = useState<Design[]>([]);
  const [selected, pick] = useState(""),
    [preview, show] = useState(false),
    [library, open] = useState(false),
    [deleting, ask] = useState("");
  const [msg, say] = useState(""),
    [ghost, paint] = useState<{
      x: number;
      y: number;
      label: string;
      slot?: number;
    }>();
  const file = useRef<HTMLInputElement>(null),
    canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<Gesture | null>(null),
    moved = useRef(false);
  const { fields } = b;
  const chosen = fields.find((f) => f.id === selected);
  const valid = schema.safeParse(b).success;
  const full = fields.length >= 60;
  function update(next: Design) {
    back([...past.slice(-39), b]);
    ahead([]);
    set(next);
    say("");
  }
  function load(d: Design) {
    update(d);
    pick("");
    open(false);
    ask("");
    show(false);
  }
  function position(item: Field, index: number) {
    const list = place(fields, item, index);
    if (!dependencyOK(list)) {
      say("فیلد شرطی باید بعد از فیلد مبنا قرار بگیرد.");
      return;
    }
    if (list.some((f, i) => f !== fields[i])) update({ ...b, fields: list });
    pick(item.id);
    requestAnimationFrame(() =>
      canvas.current
        ?.querySelectorAll("[data-field]")
        [list.indexOf(item)]?.scrollIntoView({ block: "nearest" }),
    );
  }
  function target(x: number, y: number, item: Field) {
    const area = canvas.current!;
    const rect = area.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)
      return;
    const nodes = Array.from(
      area.querySelectorAll<HTMLElement>("[data-field]"),
    ).filter((n) => n.dataset.field !== item.id);
    for (const [i, n] of nodes.entries()) {
      const r = n.getBoundingClientRect();
      if (y < r.top) return i;
      if (y <= r.bottom) {
        if (r.width < rect.width * 0.7) {
          if (x > r.right) return i;
          if (x < r.left) continue;
          return x > r.left + r.width / 2 ? i : i + 1;
        }
        return y < r.top + r.height / 2 ? i : i + 1;
      }
    }
    return nodes.length;
  }
  function cancel() {
    drag.current = null;
    paint(undefined);
  }
  function gesture(item: Field, click: () => void) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (!e.isPrimary || e.button !== 0 || drag.current) return;
        moved.current = false;
        drag.current = {
          x: e.clientX,
          y: e.clientY,
          item,
          pointer: e.pointerId,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: PointerEvent) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.pointer) return;
        if (!moved.current && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6)
          return;
        moved.current = true;
        paint({
          x: e.clientX,
          y: e.clientY,
          label: d.item.label,
          slot: target(e.clientX, e.clientY, d.item),
        });
        if (e.clientY < 65 || e.clientY > innerHeight - 65)
          window.scrollBy(0, e.clientY < 65 ? -22 : 22);
      },
      onPointerUp: (e: PointerEvent) => {
        const d = drag.current;
        if (!d || e.pointerId !== d.pointer) return;
        if (moved.current) {
          const index = target(e.clientX, e.clientY, d.item);
          if (index !== undefined) position(d.item, index);
        }
        cancel();
      },
      onLostPointerCapture: cancel,
      onPointerCancel: cancel,
      onClick: (e: { detail: number }) => {
        if (!e.detail || !moved.current) click();
      },
    };
  }
  async function importFile(f: File) {
    try {
      if (f.size > 500000) throw Error();
      const parsed = schema.parse(JSON.parse(await f.text()));
      load({ ...parsed, id: uid() });
      say("فرم وارد شد. برای نگهداری آن ذخیره را بزنید.");
    } catch {
      say("فایل فرم معتبر نیست یا بیش از ۵۰۰ کیلوبایت است.");
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(b, null, 2)], { type: "application/json" }),
    );
    a.download = "form.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const rest = fields.filter((f) => f.id !== drag.current?.item.id);
  const before = ghost?.slot === undefined ? undefined : rest[ghost.slot]?.id;
  const saved = items.find((a) => a.id === b.id);
  return (
    <div
      className="fb"
      dir="rtl"
      style={{ "--fb": b.theme } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
    >
      <div className="fbTop">
        <div>
          <small>
            <PanelsTopLeft /> فرم‌ساز · {fields.length.toLocaleString("fa")}{" "}
            فیلد
          </small>
          <h1>{b.title || "بدون عنوان"}</h1>
        </div>
        <button onClick={() => open(true)}>
          <FolderOpen />
          فرم‌های من
        </button>
        <button
          disabled={!valid || !canEdit(storage.phase)}
          onClick={() => {
            const next = b.id === "sample" ? { ...b, id: uid() } : b;
            save(next);
            set(next);
            say("");
          }}
        >
          <Save />
          ذخیره
        </button>
        <button disabled={!valid && !preview} onClick={() => show(!preview)}>
          {preview ? (
            <>
              <Pencil />
              طراحی
            </>
          ) : (
            <>
              <Eye />
              پیش‌نمایش
            </>
          )}
        </button>
      </div>
      {storage.phase !== "ready" &&
        storage.phase !== "saving" &&
        storage.phase !== "loading" && (
          <div role="alert">
            خواندن یا ذخیره فرم ممکن نشد.
            <button onClick={() => void storage.retry()}>تلاش دوباره</button>
          </div>
        )}
      {preview ? (
        <Preview b={b} />
      ) : (
        <>
          <div className="fbTools">
            <button
              onClick={() =>
                load({
                  ...sample,
                  id: uid(),
                  title: "فرم جدید",
                  description: "",
                  fields: [],
                })
              }
            >
              <Plus />
              فرم جدید
            </button>
            <button onClick={() => load(sample)}>نمونه</button>
            <button onClick={() => pick("")}>
              <Settings2 />
              تنظیمات فرم
            </button>
            <button
              aria-label="واگرد"
              disabled={!past.length}
              onClick={() => {
                ahead([b, ...future]);
                set(past.at(-1)!);
                back(past.slice(0, -1));
                say("");
              }}
            >
              <Undo2 />
            </button>
            <button
              aria-label="انجام دوباره"
              disabled={!future.length}
              onClick={() => {
                back([...past, b]);
                set(future[0]);
                ahead(future.slice(1));
                say("");
              }}
            >
              <Redo2 />
            </button>
            <button onClick={() => file.current?.click()}>
              <Upload />
              ورود JSON
            </button>
            <input
              hidden
              ref={file}
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importFile(f);
                e.target.value = "";
              }}
            />
            <button disabled={!valid} onClick={download}>
              <Download />
              خروجی JSON
            </button>
            <small role="status">
              {storage.phase === "saving"
                ? "در حال ذخیره…"
                : storage.phase === "ready" &&
                    JSON.stringify(saved) === JSON.stringify(b)
                  ? "ذخیره شده"
                  : "پیش‌نویس محلی · ذخیره کنید"}
            </small>
          </div>
          {!valid && (
            <p role="alert">
              {!dependencyOK(fields)
                ? "شرط نمایش را اصلاح کنید. گزینهٔ مبنا حذف یا ویرایش شده است."
                : "عنوان‌ها و متن دکمه را تکمیل کنید. فهرست‌ها باید ۲ تا ۳۰ گزینهٔ متفاوت داشته باشند."}
            </p>
          )}
          {msg && <p role="status">{msg}</p>}
          <div className="fbLayout">
            <div className="fbPanel fbLibrary">
              <strong>افزودن فیلد</strong>
              <small>
                {full ? "حداکثر ۶۰ فیلد" : "بکشید یا روی فیلد بزنید."}
              </small>
              <div>
                {kinds.map((kind) => {
                  const Icon = icons[kind],
                    item = make(kind, uid());
                  return (
                    <button
                      key={kind}
                      disabled={full}
                      className="fbDrag"
                      {...gesture(item, () => position(item, fields.length))}
                    >
                      <Icon />
                      {labels[kind]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="fbSheet" ref={canvas}>
              <button className="fbTitle" onClick={() => pick("")}>
                {b.title || "عنوان فرم"}
                <Pencil />
              </button>
              <p>{b.description}</p>
              <div className="fbRows">
                {fields.map((f, i) => (
                  <div
                    key={f.id}
                    data-field={f.id}
                    className={[
                      "fbItem",
                      f.half ? "" : "fbFull",
                      f === chosen ? "fbSelected" : "",
                      before === f.id ? "fbBefore" : "",
                      ghost && drag.current?.item.id === f.id
                        ? "opacity-50"
                        : "",
                    ].join(" ")}
                  >
                    <div className="fbActions">
                      <button
                        className="fbDrag"
                        aria-label={"جابجایی " + f.label}
                        {...gesture(f, () => pick(f.id))}
                      >
                        <GripVertical />
                      </button>
                      {f.when && <Workflow aria-label="شرطی" />}
                      <button
                        aria-label={"ویرایش " + f.label}
                        onClick={() => pick(f.id)}
                      >
                        <Pencil />
                      </button>
                      <button
                        disabled={!i}
                        aria-label="بالاتر"
                        onClick={() => position(f, i - 1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        disabled={i === fields.length - 1}
                        aria-label="پایین‌تر"
                        onClick={() => position(f, i + 1)}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        disabled={full}
                        aria-label="تکثیر"
                        onClick={() => position({ ...f, id: uid() }, i + 1)}
                      >
                        <Copy />
                      </button>
                      <button
                        aria-label={"حذف " + f.label}
                        onClick={() => {
                          update({ ...b, fields: discard(fields, f.id) });
                          if (fields.some((a) => a.when?.id === f.id))
                            say(
                              "شرط‌های وابسته حذف شدند. برای بازگردانی واگرد را بزنید.",
                            );
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                    <div onClick={() => pick(f.id)} className="cursor-pointer">
                      <div inert className="pointer-events-none">
                        <Control f={f} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {(!fields.length || ghost?.slot === rest.length) && (
                <div className="fbDrop">فیلد را اینجا رها کنید</div>
              )}
              <button className="fbMain" onClick={() => pick("")}>
                {b.submit || "دکمه ارسال"}
              </button>
            </div>
            <Inspector b={b} f={chosen} update={update} />
          </div>
          {ghost && (
            <div className="fbGhost" style={{ left: ghost.x, top: ghost.y }}>
              {ghost.label}
            </div>
          )}
        </>
      )}
      {library && (
        <NativeModal
          title="فرم‌های من"
          close={() => {
            open(false);
            ask("");
          }}
        >
          <div className="grid gap-3">
            {!items.length && <p>هنوز فرمی ذخیره نشده است.</p>}
            {items.map((d) => (
              <div className="flex items-center gap-2" key={d.id}>
                <button className="flex-1" onClick={() => load(d)}>
                  {d.title}
                </button>
                <button
                  aria-label="کپی فرم"
                  onClick={() =>
                    load({
                      ...d,
                      title: ("کپی " + d.title).slice(0, 80),
                      id: uid(),
                    })
                  }
                >
                  <Copy />
                </button>
                <button
                  aria-label="حذف فرم"
                  onClick={() => {
                    if (deleting === d.id) {
                      remove(d.id);
                      ask("");
                    } else ask(d.id);
                  }}
                >
                  {deleting === d.id ? "حذف قطعی" : <Trash2 />}
                </button>
              </div>
            ))}
          </div>
        </NativeModal>
      )}
    </div>
  );
}
