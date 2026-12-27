import { useState } from "react";
import { z } from "zod";
import {
  CalendarCheck,
  Star,
  Search,
  MapPin,
  Clock,
  Stethoscope,
  ArrowLeft,
  HeartPulse,
  Baby,
  Eye,
  Sparkles,
  LayoutGrid,
  Video,
  Building2,
} from "lucide-react";
import { collection, canEdit } from "../../shared/storage";
import { full, localDay, ms, formatter } from "../../shared/dates";
import { NativeModal } from "../../shared/ui/NativeModal";
import { slots, normalize, times } from "./model";
import "./doctor.css";
const doctors = [
  {
    id: 5,
    name: "مهسا نادری",
    field: "پوست و مو",
    area: "ونک",
    years: 12,
    rating: 4.9,
    fee: 380000,
  },
  {
    id: 11,
    name: "آرمان راد",
    field: "قلب و عروق",
    area: "سعادت‌آباد",
    years: 16,
    rating: 4.8,
    fee: 450000,
  },
  {
    id: 47,
    name: "نگین رضایی",
    field: "کودکان",
    area: "پاسداران",
    years: 9,
    rating: 4.9,
    fee: 320000,
  },
  {
    id: 12,
    name: "سامان امیری",
    field: "چشم‌پزشکی",
    area: "یوسف‌آباد",
    years: 14,
    rating: 4.7,
    fee: 350000,
  },
  {
    id: 44,
    name: "سارا دانا",
    field: "پوست و مو",
    area: "انقلاب",
    years: 8,
    rating: 4.8,
    fee: 300000,
  },
  {
    id: 15,
    name: "نوید کیا",
    field: "عمومی",
    area: "تجریش",
    years: 11,
    rating: 4.9,
    fee: 240000,
  },
];
type Doctor = (typeof doctors)[number];
const schema = z.object({
  id: z.string(),
  doctor: z.int().refine((id) => doctors.some((d) => d.id === id)),
  day: z.int().min(0).max(100000),
  time: z.string().refine((t) => times.includes(t)),
  online: z.boolean(),
});
type Booking = z.infer<typeof schema>;
const useBookings = collection<Booking>("roozin-doctor", schema);
const fa = (n: number) => n.toLocaleString("fa-IR");
const hour = (s: string) => s.replace(/\d/g, (d) => fa(+d));
const date = (day: number) => full.format(day * ms);
const weekday = formatter({ weekday: "short" });
const short = formatter({ day: "numeric", month: "short" });
const filters = [
  ["همه", LayoutGrid],
  ["پوست و مو", Sparkles],
  ["قلب و عروق", HeartPulse],
  ["کودکان", Baby],
  ["چشم‌پزشکی", Eye],
  ["عمومی", Stethoscope],
] as const;
function Identity({ d }: { d: Doctor }) {
  return (
    <div className="vdIdentity">
      <img
        alt=""
        src={import.meta.env.BASE_URL + "views/avatar" + d.id + ".jpg"}
      />
      <div>
        <h3>دکتر {d.name}</h3>
        <span>{d.field}</span>
      </div>
      <b>
        <Star size={15} fill="currentColor" />
        {fa(d.rating)}
      </b>
    </div>
  );
}
function Picker({
  d,
  days,
  items,
  confirm,
}: {
  d: Doctor;
  days: number[];
  items: Booking[];
  confirm: (b: Booking) => void;
}) {
  const [day, setDay] = useState(
    days.find((n) => slots(d.id, n, items).length) ?? days[0],
  );
  const [time, pick] = useState(""),
    [online, mode] = useState(false);
  const free = slots(d.id, day, items);
  const [error, warn] = useState(false);
  return (
    <div className="vd vdPicker">
      <Identity d={d} />
      <div className="vdChoices">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            aria-pressed={online === v}
            onClick={() => mode(v)}
          >
            {v ? <Video /> : <Building2 />}
            {v ? "آنلاین" : "حضوری"}
          </button>
        ))}
      </div>
      <h3>انتخاب روز</h3>
      <div className="vdDays">
        {days.map((n) => (
          <button
            key={n}
            disabled={!slots(d.id, n, items).length}
            aria-pressed={n === day}
            onClick={() => {
              setDay(n);
              pick("");
            }}
          >
            {weekday.format(n * ms)}
            <strong>{short.format(n * ms)}</strong>
          </button>
        ))}
      </div>
      <h3>ساعت‌های آزاد · به وقت دستگاه</h3>
      <div className="vdTimes">
        {free.map((t) => (
          <button
            dir="ltr"
            key={t}
            aria-pressed={time === t}
            onClick={() => pick(t)}
          >
            {hour(t)}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {date(day)} {hour(time)} · {online ? "آنلاین" : "تهران، " + d.area} ·{" "}
        {fa(d.fee)} تومان
      </p>
      {error && (
        <p role="alert">
          این زمان دیگر قابل انتخاب نیست. پنجره را ببندید و دوباره انتخاب کنید.
        </p>
      )}
      <button
        className="vdPrimary"
        disabled={!free.includes(time)}
        onClick={() => {
          if (
            day <= localDay() ||
            !slots(d.id, day, useBookings.getState().items).includes(time)
          )
            return warn(true);
          confirm({ id: day + "-" + time, doctor: d.id, day, time, online });
        }}
      >
        تأیید نوبت آزمایشی
      </button>
    </div>
  );
}
export default function DoctorPage() {
  const { items, storage, save, remove } = useBookings();
  const [query, search] = useState(""),
    [field, filter] = useState("همه"),
    [chosen, select] = useState<Doctor>(),
    [mine, show] = useState(false),
    [cancel, ask] = useState<Booking>(),
    [notice, message] = useState("");
  const today = localDay();
  const days = Array.from({ length: 7 }, (_, i) => today + i + 1);
  const list = doctors.filter(
    (d) =>
      (field === "همه" || field === d.field) &&
      normalize("دکتر" + d.name + d.field + "تهران" + d.area).includes(
        normalize(query),
      ),
  );
  const visits = items
    .slice()
    .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
  function reset() {
    search("");
    filter("همه");
    show(false);
    message("");
  }
  if (!canEdit(storage.phase))
    return storage.phase === "loading" ? (
      <p>در حال دریافت نوبت‌ها…</p>
    ) : (
      <button onClick={storage.retry}>
        خواندن نوبت‌ها ممکن نشد · تلاش دوباره
      </button>
    );
  return (
    <div dir="rtl" className="vd">
      <header className="vdHero">
        <div className="vdFoot">
          <button onClick={reset}>
            <Stethoscope />
            وقت دکتر
          </button>
          <button
            onClick={() => {
              show(!mine);
              message("");
            }}
          >
            <CalendarCheck size={19} />
            {mine ? "جست‌وجوی پزشک" : "نوبت‌های من · " + fa(items.length)}
          </button>
        </div>
        <h1>{mine ? "نوبت‌های من" : "پزشک دلخواهت را پیدا کن"}</h1>
        <p>
          دموی نوبت‌دهی · پزشکان و زمان‌ها نمونه‌اند و رزرو واقعی انجام نمی‌شود.
        </p>
        {!mine && (
          <label>
            <Search />
            <input
              type="search"
              aria-label="جست‌وجوی پزشک"
              placeholder="نام پزشک، تخصص یا محله…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        )}
      </header>
      {storage.phase === "unsaved" && (
        <button role="alert" onClick={storage.retry}>
          ذخیره انجام نشد · تلاش مجدد
        </button>
      )}
      {notice && (
        <div role="status" className="vdNext">
          {notice}
        </div>
      )}
      {mine ? (
        <>
          <div className="vdGrid">
            {visits.map((b) => {
              const d = doctors.find((d) => d.id === b.doctor)!;
              return (
                <article key={b.id}>
                  <Identity d={d} />
                  <div className="vdNext">
                    {date(b.day)} · {hour(b.time)}
                  </div>
                  <div className="vdFoot">
                    {b.online ? "آنلاین" : "حضوری · " + d.area}
                    <button className="text-rose-500" onClick={() => ask(b)}>
                      حذف نوبت
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {!items.length && <p>هنوز نوبتی ندارید.</p>}
          <button className="vdPrimary" onClick={reset}>
            انتخاب پزشک
          </button>
        </>
      ) : (
        <>
          <nav className="vdFilters" aria-label="تخصص">
            {filters.map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={field === name}
                onClick={() => filter(name)}
              >
                <Icon size={20} />
                {name}
              </button>
            ))}
          </nav>
          <div className="vdFoot">
            <h2>پزشکان تهران · {fa(list.length)}</h2>
            <small>اولین زمان آزاد از فردا</small>
          </div>
          <div className="vdGrid">
            {list.map((d) => {
              const day = days.find((n) => slots(d.id, n, items).length);
              return (
                <article key={d.id}>
                  <Identity d={d} />
                  <div className="vdMeta">
                    <span>
                      <MapPin size={16} />
                      تهران، {d.area}
                    </span>
                    <span>{fa(d.years)} سال تجربه</span>
                  </div>
                  <div className="vdNext">
                    <Clock size={17} />
                    {day
                      ? date(day) + " · " + hour(slots(d.id, day, items)[0])
                      : "ظرفیت تکمیل است"}
                  </div>
                  <div className="vdFoot">
                    <div>
                      <small>هزینهٔ ویزیت</small>
                      <strong>{fa(d.fee)} تومان</strong>
                    </div>
                    <button
                      className="vdBook"
                      disabled={!day}
                      onClick={() => select(d)}
                    >
                      دریافت نوبت
                      <span aria-hidden="true"><ArrowLeft size={16} /></span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {!list.length && (
            <button onClick={reset}>پزشکی پیدا نشد · پاک کردن فیلترها</button>
          )}
        </>
      )}
      {chosen && (
        <NativeModal
          title="انتخاب نوبت آزمایشی"
          size="lg"
          close={() => select(undefined)}
        >
          <Picker
            d={chosen}
            items={items}
            days={days}
            confirm={(b) => {
              save(b);
              select(undefined);
              show(true);
              message(
                "نوبت آزمایشی ثبت شد · " + date(b.day) + " · " + hour(b.time),
              );
            }}
          />
        </NativeModal>
      )}
      {cancel && (
        <NativeModal title="حذف نوبت آزمایشی" close={() => ask(undefined)}>
          <div className="vd">
            <p>
              نوبت {date(cancel.day)} ساعت {hour(cancel.time)} حذف شود؟
            </p>
            <div className="vdFoot">
              <button onClick={() => ask(undefined)}>انصراف</button>
              <button
                className="vdPrimary"
                onClick={() => {
                  remove(cancel.id);
                  ask(undefined);
                  message("نوبت حذف شد");
                }}
              >
                تأیید حذف
              </button>
            </div>
          </div>
        </NativeModal>
      )}
    </div>
  );
}
