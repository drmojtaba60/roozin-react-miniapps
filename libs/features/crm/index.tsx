import { useRef, useState, useEffect, type CSSProperties } from "react";
import {
  Plus,
  Phone,
  Mail,
  CalendarClock,
  Users,
  Columns3,
  Search,
  TrendingUp,
  Wallet,
  Target,
  Trash2,
  Pencil,
  Check,
  BriefcaseBusiness,
  ChevronLeft,
} from "lucide-react";
import { collection, canEdit } from "../../shared/storage";
import { DuePicker } from "../../shared/DuePicker";
import { localDay, dueLabel, ms, full } from "../../shared/dates";
import { NativeModal } from "../../shared/ui/NativeModal";
import {
  contact,
  stages,
  transition,
  examples,
  summary,
  digits,
  phoneKey,
  matches,
  record,
  type Contact,
  type Stage,
} from "./model";
import "./crm.css";
const useCRM = collection<Contact>("roozin-crm", contact);
const fa = (n: number) => n.toLocaleString("fa-IR");
const tint = (s: Stage) =>
  ({
    "--tone": ["#5476e6", "#9155db", "#db8319", "#059980", "#d65370"][
      stages.indexOf(s)
    ],
  }) as CSSProperties;
const date = (d: number) => dueLabel.format(d * ms);
function Identity({ c }: { c: Contact }) {
  return (
    <span className="crIdentity">
      <span>
        {c.name
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0])
          .join("")}
      </span>
      <span>
        <strong>{c.name}</strong>
        <small>{c.company || "شخص حقیقی"}</small>
      </span>
    </span>
  );
}
function Editor({
  current,
  rows,
  save,
  close,
}: {
  current?: Contact;
  rows: Contact[];
  save: (c: Contact) => void;
  close: () => void;
}) {
  const [due, setDue] = useState(current?.due);
  const [error, warn] = useState("");
  return (
    <NativeModal title={current ? "ویرایش پرونده" : "مشتری جدید"} close={close}>
      <form
        className="crForm"
        onSubmit={(e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const field = (key: string) => String(fields.get(key) ?? "").trim();
          const amount = digits(field("amount")).replace(/[,٬]/g, "") || "0";
          if (!/^\d{1,12}$/.test(amount))
            return warn("مبلغ باید عدد صحیح تا ۱۲ رقم باشد.");
          const result = contact.safeParse({
            id: current?.id ?? crypto.randomUUID(),
            name: field("name"),
            phone: digits(field("phone")).replace(/[\s()-]/g, ""),
            email: field("email"),
            company: field("company"),
            stage: field("stage"),
            amount: Number(amount),
            deal: field("deal"),
            due,
            log: current?.log ?? [],
          });
          if (!result.success)
            return warn(
              "نام، شماره تماس ۷ تا ۱۵ رقمی و قالب ایمیل را بررسی کنید.",
            );
          const c = result.data;
          if (
            rows.some(
              (r) => r.id !== c.id && phoneKey(r.phone) === phoneKey(c.phone),
            )
          )
            return warn("این شماره قبلاً ثبت شده است.");
          save(
            record(
              c,
              current
                ? current.stage !== c.stage
                  ? current.stage + " ← " + c.stage
                  : "ویرایش پرونده"
                : "ثبت مشتری در مرحلهٔ " + c.stage,
            ),
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            نام و نام خانوادگی *
            <input
              name="name"
              required
              maxLength={70}
              defaultValue={current?.name}
            />
          </label>
          <label>
            شماره تماس *
            <input
              name="phone"
              type="tel"
              dir="ltr"
              maxLength={24}
              required
              defaultValue={current?.phone}
            />
          </label>
          <label>
            شرکت
            <input
              name="company"
              maxLength={70}
              defaultValue={current?.company}
            />
          </label>
          <label>
            ایمیل
            <input
              type="email"
              name="email"
              dir="ltr"
              defaultValue={current?.email}
            />
          </label>
          <label>
            عنوان فرصت فروش
            <input name="deal" maxLength={90} defaultValue={current?.deal} />
          </label>
          <label>
            مبلغ به تومان
            <input
              name="amount"
              inputMode="numeric"
              defaultValue={current?.amount}
            />
          </label>
        </div>
        <label>
          مرحلهٔ فروش
          <select name="stage" defaultValue={current?.stage}>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <DuePicker label="پیگیری بعدی" value={due} onChange={setDue} />
        {error && <p role="alert">{error}</p>}
        <button className="crPrimary">
          <Check />
          ذخیره پرونده
        </button>
      </form>
    </NativeModal>
  );
}
function Profile({
  c,
  save,
  close,
  edit,
  remove,
  demo,
}: {
  c: Contact;
  save: (c: Contact) => void;
  close: () => void;
  edit: () => void;
  remove: () => void;
  demo: boolean;
}) {
  const [confirm, ask] = useState(false);
  const [due, setDue] = useState(c.due);
  return (
    <NativeModal drawer title="پرونده مشتری" close={close}>
      <div className="crForm" style={tint(c.stage)}>
        <div className="flex items-center justify-between">
          <Identity c={c} />
          <button onClick={edit}>
            <Pencil />
            ویرایش
          </button>
        </div>
        <a
          dir="ltr"
          className="flex gap-2"
          href={demo ? undefined : "tel:" + c.phone}
        >
          <Phone />
          {c.phone}
        </a>
        {c.email && (
          <a
            dir="ltr"
            className="flex gap-2"
            href={demo ? undefined : "mailto:" + c.email}
          >
            <Mail />
            {c.email}
          </a>
        )}
        <strong>
          {c.deal || "فرصت فروش"} · {fa(c.amount)} تومان
        </strong>
        <select
          aria-label="مرحله فروش"
          value={c.stage}
          onChange={(e) => save(transition(c, e.target.value as Stage))}
        >
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <DuePicker
          label="پیگیری بعدی"
          value={due}
          onChange={(d) => {
            setDue(d);
            save(
              record(
                { ...c, due: d },
                d === undefined ? "لغو پیگیری" : "پیگیری در " + date(d),
              ),
            );
          }}
        />
        {c.due !== undefined && (
          <button
            className="crSoft"
            onClick={() => {
              setDue(undefined);
              save(record({ ...c, due: undefined }, "پیگیری انجام شد"));
            }}
          >
            <Check />
            ثبت انجام پیگیری
          </button>
        )}
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const text = String(f.get("text")).trim();
            if (text) {
              save(record(c, f.get("kind") + " · " + text));
              e.currentTarget.reset();
            }
          }}
        >
          <label>
            ثبت تعامل
            <select name="kind">
              {["تماس", "جلسه", "پیام", "یادداشت"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <textarea
            name="text"
            required
            aria-label="شرح تعامل"
            maxLength={1400}
            placeholder="خلاصهٔ گفت‌وگو و قدم بعدی…"
          />
          <button className="crPrimary">ثبت تعامل</button>
        </form>
        <strong>تاریخچه ارتباط</strong>
        {c.log.map((l, i) => (
          <div className="crLog" key={i}>
            <small>{new Date(l.at).toLocaleString("fa-IR")}</small>
            {l.text}
          </div>
        ))}
        {confirm ? (
          <div className="flex flex-wrap gap-2">
            <span>پرونده و همهٔ تعاملات حذف شوند؟</span>
            <button className="text-rose-600" onClick={remove}>
              حذف قطعی
            </button>
            <button onClick={() => ask(false)}>انصراف</button>
          </div>
        ) : (
          <button className="text-rose-600" onClick={() => ask(true)}>
            <Trash2 />
            حذف مشتری
          </button>
        )}
      </div>
    </NativeModal>
  );
}
export default function CRM() {
  const { items, storage, save, remove } = useCRM();
  const [today, day] = useState(() => localDay());
  useEffect(() => {
    const timer = setInterval(() => day(localDay()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [sample, setSample] = useState(() => examples(today)),
    [mode, choose] = useState<boolean>();
  const demo = mode ?? !items.length;
  const data = demo ? sample : items;
  const [view, show] = useState(0),
    [q, search] = useState(""),
    [id, pick] = useState(""),
    [editing, edit] = useState(false);
  const origin = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const moved = useRef(false);
  const [drag, start] = useState<{ id: string; x: number; y: number }>();
  const [over, hover] = useState<Stage>();
  function destination(x: number, y: number) {
    const stage = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-cr-stage]")?.dataset.crStage;
    return stages.find((s) => s === stage);
  }
  function release() {
    origin.current = null;
    start(undefined);
    hover(undefined);
  }
  const c = data.find((r) => r.id === id);
  const rows = data.filter((r) => matches(r, q));
  const stats = summary(data, today);
  const scheduled = rows
    .filter((r) => r.due !== undefined)
    .sort((a, b) => a.due! - b.due!);
  function update(r: Contact) {
    if (demo) setSample((list) => [r, ...list.filter((a) => a.id !== r.id)]);
    else save(r);
  }
  function due(r: Contact) {
    return (
      r.due !== undefined && (
        <span className={"crDue " + (r.due < today ? "crLate" : "")}>
          <CalendarClock />
          {r.due === today
            ? "امروز"
            : r.due < today
              ? fa(today - r.due) + " روز تأخیر"
              : date(r.due)}
        </span>
      )
    );
  }
  if (storage.phase === "loading") return <p>در حال خواندن پرونده‌ها…</p>;
  return (
    <div dir="rtl" className="crm grid min-w-0 gap-5">
      {storage.phase !== "ready" && storage.phase !== "saving" && (
        <div role="alert">
          {storage.phase === "unsaved"
            ? "تغییرات ذخیره نشده‌اند."
            : "خواندن پرونده‌ها ممکن نشد."}
          <button onClick={() => void storage.retry()}>تلاش دوباره</button>
        </div>
      )}
      <div className="crHero">
        <div>
          <small>
            <BriefcaseBusiness /> مدیریت ارتباط با مشتری ·{" "}
            {full.format(today * ms)}
          </small>
          <h1>میز فروش</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              choose(!demo);
              search("");
              show(0);
            }}
          >
            {demo ? "مشتریان من" : "مشاهدهٔ نمونه"}
          </button>
          <button
            disabled={!canEdit(storage.phase)}
            onClick={() => {
              pick("");
              edit(true);
            }}
          >
            <Plus />
            مشتری جدید
          </button>
        </div>
      </div>
      {demo && (
        <div className="crHint">
          نمایش نمونه · تغییرات کارت‌های نمونه موقت‌اند. «مشتری جدید» در
          پرونده‌های شخصی ذخیره می‌شود.
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(
          [
            ["ارزش فرصت‌های باز", fa(stats.open), "تومان", TrendingUp],
            ["فروش موفق", fa(stats.sales), "تومان", Wallet],
            ["نرخ برد", fa(stats.rate) + "٪", "از فرصت‌های بسته", Target],
            ["پیگیری تا امروز", fa(stats.due), "مورد", CalendarClock],
          ] as const
        ).map(([title, value, unit, Icon], i) => (
          <div
            className="crStat"
            key={title}
            style={tint(stages[[0, 3, 1, 2][i]])}
          >
            <small>
              <Icon />
              {title}
            </small>
            <strong>{value}</strong> <span>{unit}</span>
          </div>
        ))}
      </div>
      <div className="crNav">
        {[Columns3, Users, CalendarClock].map((Icon, i) => (
          <button key={i} aria-pressed={view === i} onClick={() => show(i)}>
            <Icon />
            {["مسیر فروش", "مشتریان", "پیگیری‌ها"][i]}
          </button>
        ))}
        <label>
          <Search />
          <input
            type="search"
            aria-label="جست‌وجوی مشتری"
            placeholder="نام، شرکت، تلفن یا فرصت…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      {!rows.length ? (
        <p className="crBlank">
          {q ? "موردی پیدا نشد." : "برای آغاز، اولین مشتری را اضافه کنید."}
        </p>
      ) : view === 0 ? (
        <div className="crBoard">
          {stages.map((s) => {
            const group = rows.filter((r) => r.stage === s);
            return (
              <div
                key={s}
                style={tint(s)}
                className={"crLane " + (over === s ? "crOver" : "")}
                data-cr-stage={s}
              >
                <div className="crHead">
                  <strong>{s}</strong>
                  <span>{fa(group.length)}</span>
                </div>
                <small>
                  {fa(group.reduce((sum, r) => sum + r.amount, 0))} تومان
                </small>
                {group.map((r) => (
                  <button
                    key={r.id}
                    className={
                      "crCard " + (drag?.id === r.id ? "opacity-50" : "")
                    }
                    onPointerDown={(e) => {
                      if (!e.isPrimary || e.button !== 0) return;
                      moved.current = false;
                      origin.current = {
                        x: e.clientX,
                        y: e.clientY,
                        pointer: e.pointerId,
                      };
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      const a = origin.current;
                      if (!a || e.pointerId !== a.pointer) return;
                      if (
                        !moved.current &&
                        Math.hypot(e.clientX - a.x, e.clientY - a.y) < 7
                      )
                        return;
                      moved.current = true;
                      start({ id: r.id, x: e.clientX, y: e.clientY });
                      hover(destination(e.clientX, e.clientY));
                    }}
                    onPointerUp={(e) => {
                      if (e.pointerId !== origin.current?.pointer) return;
                      const target = destination(e.clientX, e.clientY);
                      if (moved.current && target && target !== r.stage)
                        update(transition(r, target));
                      release();
                    }}
                    onPointerCancel={release}
                    onLostPointerCapture={release}
                    onClick={(e) => {
                      if (!e.detail || !moved.current) pick(r.id);
                    }}
                  >
                    <Identity c={r} />
                    <span>{r.deal || "بدون عنوان"}</span>
                    <strong>{fa(r.amount)} تومان</strong>
                    {due(r)}
                    {drag?.id === r.id && (
                      <span
                        className="crGhost"
                        style={{ left: drag.x, top: drag.y }}
                      >
                        {r.name}
                      </span>
                    )}
                  </button>
                ))}
                {!group.length && <div className="crBlank">بدون فرصت</div>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-2">
          {view === 2 && !scheduled.length && (
            <p className="crBlank">پیگیری زمان‌بندی‌شده‌ای نیست.</p>
          )}
          {(view === 1 ? rows : scheduled).map((r) => (
            <button
              key={r.id}
              className="crRow"
              style={tint(r.stage)}
              onClick={() => pick(r.id)}
            >
              <Identity c={r} />
              <span dir="ltr">{r.phone}</span>
              <span>{r.stage}</span>
              <span>{fa(r.amount)} تومان</span>
              <span>{due(r)}</span>
              <ChevronLeft />
            </button>
          ))}
        </div>
      )}
      {editing ? (
        <Editor
          current={c}
          rows={c ? data : items}
          close={() => edit(false)}
          save={(r) => {
            if (!c) {
              save(r);
              choose(false);
              show(0);
              search("");
            } else update(r);
            edit(false);
            pick(r.id);
          }}
        />
      ) : (
        c && (
          <Profile
            c={c}
            demo={demo}
            save={update}
            edit={() => edit(true)}
            close={() => pick("")}
            remove={() => {
              if (demo) setSample(data.filter((r) => r.id !== id));
              else remove(id);
              pick("");
            }}
          />
        )
      )}
    </div>
  );
}
