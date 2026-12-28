import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock3,
  MapPin,
  CalendarRange,
  List,
  Expand,
  Search,
} from "lucide-react";
import { Session } from "../../ui/Session";
import {
  apiError,
  signalChange,
  useRefresh,
  type Scope,
} from "../../data/profiles";
import { schedule, kinds, type Appointment } from "../../data/appointments";
import {
  fa,
  iso,
  jump,
  month,
  label,
  ordinal,
  parts,
  today,
  clock,
  names,
  type System,
} from "./calendar";
import { Editor } from "./Editor";
import "./calendar.css";
const weekdays = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
const views = [
  ["month", "ماهانه", CalendarDays],
  ["wide", "گسترده", Expand],
  ["list", "فهرست", List],
] as const;
type Props = { scope: Scope; personal: boolean };
export default function Appointments(props: Props) {
  return (
    <Session scope={props.scope}>
      {(user, refresh) => (
        <Planner key={user.id} {...props} refresh={refresh} />
      )}
    </Session>
  );
}
function Planner({
  scope,
  personal,
  refresh,
}: Props & { refresh: () => void }) {
  const [system, setSystem] = useState<System>("persian"),
    [selected, select] = useState(today),
    [view, setView] = useState("month");
  const [data, setData] = useState<Appointment[]>([]),
    [loading, wait] = useState(true),
    [error, warn] = useState(""),
    [notice, notify] = useState("");
  const [editor, open] = useState<{ day: number; row?: Appointment }>(),
    [filter, setFilter] = useState(""),
    [query, search] = useState(""),
    [revision, rev] = useState(0);
  const reload = useCallback(() => rev((i) => i + 1), []);
  useRefresh(reload);
  const cal = month(selected, system);
  const { first, until, begin, length } = cal;
  const other = system === "persian" ? "gregory" : "persian";
  const entity = personal ? "رویداد" : "قرار";
  const now = today();
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      wait(true);
      warn("");
      try {
        const rows = await schedule(scope, personal).list(
          iso(begin),
          iso(begin + length),
          ctrl.signal,
        );
        if (!ctrl.signal.aborted) setData(rows);
      } catch (e) {
        if (!ctrl.signal.aborted) {
          const failure = apiError(e);
          warn(failure.message);
          setData([]);
          if (failure.status === 401) refresh();
        }
      } finally {
        if (!ctrl.signal.aborted) wait(false);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [begin, length, revision, scope, personal, refresh]);
  const grouped = new Map<string, Appointment[]>();
  for (const row of data) {
    const a = row.details;
    if (
      (filter && a.kind !== filter) ||
      ![a.title, a.notes, a.place]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
      continue;
    const group = grouped.get(a.day) ?? [];
    group.push(row);
    grouped.set(a.day, group);
  }
  const daily = grouped.get(iso(selected)) ?? [];
  const monthly = Array.from(grouped.entries()).filter(
    ([day]) => day >= iso(first) && day < iso(until),
  );
  const count = monthly.reduce((num, [, entries]) => num + entries.length, 0);
  function navigate(day: number) {
    if (iso(day) >= "1900-01-01" && iso(day) <= "2200-12-31") {
      select(day);
      notify("");
    }
  }
  function edit(row: Appointment) {
    open({ row, day: ordinal(row.details.day) });
  }
  function card(row: Appointment) {
    const a = row.details;
    return (
      <button
        key={row.id}
        className="agendaEntry"
        data-kind={a.kind}
        onClick={() => edit(row)}
      >
        <span>
          <Clock3 />
          {a.end === 1440 ? (
            "تمام‌روز"
          ) : (
            <bdi>
              {clock(a.start)} – {clock(a.end)}
            </bdi>
          )}
          <em>{kinds[a.kind]}</em>
        </span>
        <strong>{a.title}</strong>
        {a.place && (
          <small>
            <MapPin />
            {a.place}
          </small>
        )}
      </button>
    );
  }
  return (
    <div className={"planner " + view + (personal ? " isPersonal" : "")}>
      <div className="planHero">
        <div className="planSymbol">
          {personal ? <CalendarHeart /> : <CalendarRange />}
        </div>
        <div>
          <h1>{personal ? "رویدادهای شخصی" : "قرارهای ملاقات"}</h1>
          <small>
            امروز، {label(now, system)} · {fa(count)} {entity} در این ماه
          </small>
        </div>
        <button onClick={() => open({ day: selected })}>
          <Plus />
          {entity} جدید
        </button>
      </div>
      <div className="planControls">
        <div className="planTabs">
          {views.map(([key, title, Icon]) => (
            <button
              key={key}
              aria-pressed={view === key}
              onClick={() => setView(key)}
            >
              <Icon />
              {title}
            </button>
          ))}
        </div>
        <div className="planTabs">
          {(["persian", "gregory"] as const).map((s) => (
            <button
              key={s}
              aria-pressed={s === system}
              onClick={() => setSystem(s)}
            >
              {s === "persian" ? "شمسی" : "میلادی"}
            </button>
          ))}
        </div>
        <label className="planSearch">
          <Search />
          <input
            aria-label="جست‌وجو در تقویم"
            placeholder="عنوان، مکان یا یادداشت…"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="فیلتر دسته"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">همهٔ دسته‌ها</option>
          {Object.entries(kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <div role="alert">
          {error} <button onClick={reload}>تلاش مجدد</button>
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      <div className="planBody">
        <section className="monthPanel" aria-label="تقویم" aria-busy={loading}>
          <div className="monthHead">
            <button
              aria-label="ماه قبل"
              onClick={() => navigate(jump(selected, -1, system))}
            >
              <ChevronRight />
            </button>
            <select
              aria-label="ماه"
              value={cal.m}
              onChange={(e) =>
                navigate(jump(selected, Number(e.target.value) - cal.m, system))
              }
            >
              {names[system].map((name, i) => (
                <option value={i + 1} key={name}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="سال"
              value={cal.year}
              onChange={(e) =>
                navigate(
                  jump(
                    selected,
                    (Number(e.target.value) - cal.year) * 12,
                    system,
                  ),
                )
              }
            >
              {Array.from({ length: 31 }, (_, i) => cal.year + i - 15).map(
                (y) => (
                  <option key={y} value={y}>
                    {fa(y)}
                  </option>
                ),
              )}
            </select>
            <button
              aria-label="ماه بعد"
              onClick={() => navigate(jump(selected, 1, system))}
            >
              <ChevronLeft />
            </button>
            <button onClick={() => navigate(today())}>امروز</button>
          </div>
          {view === "list" ? (
            <div className="agendaList">
              {!monthly.length && !loading && <p>موردی در این ماه پیدا نشد.</p>}
              {monthly.map(([day, entries]) => (
                <section key={day}>
                  <h3>{label(ordinal(day), system)}</h3>
                  {entries.map(card)}
                </section>
              ))}
            </div>
          ) : (
            <div className="planScroll">
              <div className="monthGrid">
                {weekdays.map((d) => (
                  <div className="weekName" key={d}>
                    <span>{d}</span>
                    <b>{d[0]}</b>
                  </div>
                ))}
                {cal.days.map((n) => {
                  const rows = grouped.get(iso(n)) ?? [];
                  const limit = view === "wide" ? 4 : 2;
                  return (
                    <div
                      key={n}
                      className="dayTile"
                      data-out={n < first || n >= until}
                      data-selected={n === selected}
                      data-today={n === now}
                    >
                      <button
                        className="pickDay"
                        aria-label={
                          label(n, system) +
                          "، " +
                          fa(rows.length) +
                          " " +
                          entity
                        }
                        aria-pressed={n === selected}
                        onClick={() => navigate(n)}
                      >
                        <b>{fa(parts(n, system).day)}</b>
                        <small>{parts(n, other).day}</small>
                      </button>
                      <div className="dayChips">
                        {rows.slice(0, limit).map((r) => (
                          <button
                            key={r.id}
                            data-kind={r.details.kind}
                            onClick={() => edit(r)}
                            title={r.details.title}
                          >
                            {view === "wide" && (
                              <bdi>
                                {r.details.end === 1440
                                  ? "تمام‌روز"
                                  : clock(r.details.start)}{" "}
                              </bdi>
                            )}
                            {r.details.title}
                          </button>
                        ))}
                        {rows.length > limit && (
                          <button onClick={() => navigate(n)}>
                            {fa(rows.length - limit)} مورد دیگر
                          </button>
                        )}
                      </div>
                      <div className="dayDots">
                        {rows.slice(0, 3).map((r) => (
                          <i key={r.id} data-kind={r.details.kind} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="planLegend">
            {Object.entries(kinds).map(([k, v]) => (
              <span key={k}>
                <i data-kind={k} />
                {v}
              </span>
            ))}
          </div>
        </section>
        {view !== "list" && (
          <section className="dayAgenda">
            <div className="daySummary">
              <div>
                <h2>
                  {weekdays[(selected - begin) % 7]}،{" "}
                  {fa(parts(selected, system).day)} {names[system][cal.m - 1]}
                </h2>
                <small>{label(selected, other)}</small>
              </div>
              <button
                aria-label={"افزودن " + entity}
                onClick={() => open({ day: selected })}
              >
                <Plus />
              </button>
            </div>
            {loading ? (
              <p>در حال دریافت…</p>
            ) : daily.length ? (
              daily.map(card)
            ) : (
              <div className="dayBlank">
                <CalendarDays />
                <p>
                  {query || filter
                    ? "نتیجه‌ای با این فیلتر نیست."
                    : "برنامه‌ای برای این روز ثبت نشده است."}
                </p>
                <button onClick={() => open({ day: selected })}>
                  ثبت {entity}
                </button>
              </div>
            )}
          </section>
        )}
      </div>
      {editor && (
        <Editor
          {...editor}
          personal={personal}
          system={system}
          scope={scope}
          close={() => open(undefined)}
          refresh={refresh}
          done={(day, removed) => {
            open(undefined);
            select(day);
            setFilter("");
            search("");
            notify(entity + (removed ? " حذف شد." : " ذخیره شد."));
            reload();
            signalChange();
          }}
        />
      )}
    </div>
  );
}
