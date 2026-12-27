import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Timer,
  Settings2,
  Volume2,
  VolumeX,
  Target,
  Flame,
  Clock,
} from "lucide-react";
import { collection, canEdit } from "../../shared/storage";
import { NativeModal } from "../../shared/ui/NativeModal";
import { initial, schema, finish, left, reset, toggle, display } from "./model";
import "./pomodoro.css";
const useTimer = collection("roozin-pomodoro", schema);
const phases = { focus: "تمرکز", short: "استراحت کوتاه", long: "استراحت بلند" };
const fields = { ...phases, goal: "هدف روزانه (دوره)" };
const fa = (n: number) => n.toLocaleString("fa-IR");
const clock = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit",
});
export default function Pomodoro() {
  const { items, storage, save } = useTimer();
  const s = items[0] ?? initial;
  const [now, update] = useState(Date.now),
    [settings, show] = useState(false),
    [notice, say] = useState(""),
    [task, write] = useState<string>();
  const audio = useRef<AudioContext | null>(null);
  const running = s.end !== null;
  const remaining = left(s, now);
  const total = s.settings[s.phase] * 60000;
  const progress = Math.max(0, Math.min(100, 100 * (1 - remaining / total)));
  const today = s.history.filter(
    (h) => new Date(h.at).toDateString() === new Date(now).toDateString(),
  );
  const name = task ?? s.task;
  function enableAudio() {
    try {
      audio.current ??= new AudioContext();
      void audio.current
        .resume()
        .catch(() => say("صدای مرورگر در دسترس نیست."));
    } catch {
      say("پخش صدا در این مرورگر ممکن نیست.");
    }
  }
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    const tick = () => {
      const time = Date.now();
      update(time);
      const current = useTimer.getState().items[0];
      if (!current || current.end === null || time < current.end) return;
      const next = finish(current, time);
      save(next);
      say(
        phases[current.phase] +
          " تمام شد. برای " +
          phases[next.phase] +
          " آماده‌ای؟",
      );
      const ctx = audio.current;
      if (current.sound && ctx?.state === "running") {
        const tone = ctx.createOscillator(),
          gain = ctx.createGain();
        tone.frequency.value = 760;
        gain.gain.value = 0.12;
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        tone.connect(gain).connect(ctx.destination);
        tone.start();
        tone.stop(ctx.currentTime + 0.5);
      }
    };
    tick();
    const timer = setInterval(tick, running ? 250 : 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [running, save]);
  if (!canEdit(storage.phase))
    return storage.phase === "loading" ? (
      <p>در حال بازیابی زمان…</p>
    ) : (
      <button onClick={storage.retry}>خطای بازیابی · تلاش دوباره</button>
    );
  function change(phase = s.phase) {
    if (
      (running || s.remaining !== total) &&
      !confirm("زمان این مرحله از ابتدا محاسبه شود؟")
    )
      return;
    save(reset({ ...s, task: name }, phase));
    say("");
  }
  return (
    <div dir="rtl" className="pm">
      <header>
        <div>
          <h1>
            <Timer />
            پومودورو
          </h1>
          <p>مدیریت زمان و تمرکز روزانه</p>
        </div>
        <button
          aria-label="صدای پایان"
          aria-pressed={s.sound}
          onClick={() => {
            if (!s.sound) enableAudio();
            save({ ...s, sound: !s.sound });
          }}
        >
          {s.sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          aria-label="تنظیمات"
          disabled={running}
          onClick={() => show(true)}
        >
          <Settings2 />
        </button>
      </header>
      {storage.phase === "unsaved" && (
        <button onClick={storage.retry}>ذخیره نشد · تلاش دوباره</button>
      )}
      <div className="pmBody">
        <section className="pmDial" data-phase={s.phase}>
          <div className="pmModes">
            {(Object.keys(phases) as (keyof typeof phases)[]).map((k) => (
              <button
                key={k}
                aria-pressed={s.phase === k}
                onClick={() => {
                  if (s.phase !== k) change(k);
                }}
              >
                {phases[k]}
              </button>
            ))}
          </div>
          <input
            maxLength={90}
            aria-label="عنوان کار"
            disabled={running}
            value={name}
            onChange={(e) => write(e.target.value)}
            onBlur={() => {
              if (name !== s.task) save({ ...s, task: name });
            }}
            placeholder="روی چه کاری تمرکز می‌کنی؟"
          />
          <div
            className="pmCircle"
            style={{
              background:
                "conic-gradient(var(--pm) " + progress + "%,#ffffff1a 0)",
            }}
          >
            <div>
              <span>
                {running
                  ? "در حال اجرا"
                  : s.remaining === total
                    ? "آمادهٔ شروع"
                    : "مکث"}
              </span>
              <strong role="timer" dir="ltr">
                {display(remaining)}
              </strong>
              <span>
                {phases[s.phase]} · {fa(s.settings[s.phase])} دقیقه
              </span>
            </div>
          </div>
          <div className="pmDots" aria-label="دوره‌های کامل این چرخه">
            {[0, 1, 2, 3].map((n) => (
              <i key={n} data-filled={n < s.round} />
            ))}
          </div>
          <div className="pmControls">
            <button aria-label="بازنشانی زمان" onClick={() => change()}>
              <RotateCcw />
            </button>
            <button
              className="pmGo"
              onClick={() => {
                const t = Date.now();
                say("");
                if (s.sound && !running) enableAudio();
                update(t);
                save(toggle({ ...s, task: name }, t));
              }}
            >
              {running ? <Pause /> : <Play />}
              {running ? "مکث" : s.remaining === total ? "شروع" : "ادامه"}
            </button>
            <button
              aria-label="رد کردن مرحله"
              onClick={() => change(s.phase === "focus" ? "short" : "focus")}
            >
              <SkipForward />
            </button>
          </div>
          <small role="status">
            {notice || "بعد از چهار تمرکز کامل، نوبت استراحت بلند است."}
          </small>
        </section>
        <aside>
          <section>
            <h2>
              <Target />
              هدف امروز
            </h2>
            <b>
              {fa(today.length)} از {fa(s.settings.goal)} دوره
            </b>
            <progress
              value={Math.min(today.length, s.settings.goal)}
              max={s.settings.goal}
            />
            <p>
              <Flame />
              {fa(today.reduce((n, h) => n + h.minutes, 0))} دقیقه تمرکز کامل
            </p>
            <small>
              هر مرحله را خودت شروع می‌کنی. فقط دوره‌های تمرکز کامل ثبت می‌شوند.
            </small>
          </section>
          <section>
            <h2>
              <Clock />
              آخرین تمرکزها
            </h2>
            {!s.history.length && <p>اولین دورهٔ کامل اینجا ثبت می‌شود.</p>}
            {s.history.slice(0, 12).map((h, i) => (
              <article key={i}>
                <b>{h.task}</b>
                <small>
                  {new Date(h.at).toLocaleDateString("fa-IR")} ·{" "}
                  {clock.format(h.at)} · {fa(h.minutes)} دقیقه
                </small>
              </article>
            ))}
          </section>
        </aside>
      </div>
      {settings && (
        <NativeModal title="تنظیمات پومودورو" close={() => show(false)}>
          <form
            className="pmSettings"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const next = {
                focus: Number(form.get("focus")),
                short: Number(form.get("short")),
                long: Number(form.get("long")),
                goal: Number(form.get("goal")),
              };
              if (
                next[s.phase] !== s.settings[s.phase] &&
                s.remaining !== total &&
                !confirm(
                  "مدت این مرحله تغییر کرده است. تایمر از ابتدا شروع شود؟",
                )
              )
                return;
              const state = { ...s, settings: next, task: name };
              save(
                next[s.phase] === s.settings[s.phase] ? state : reset(state),
              );
              show(false);
            }}
          >
            {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
              <label key={k}>
                {fields[k]} {k !== "goal" && "(دقیقه)"}
                <input
                  name={k}
                  type="number"
                  required
                  min={1}
                  max={k === "goal" ? 24 : 120}
                  defaultValue={s.settings[k]}
                />
              </label>
            ))}
            <button>ذخیره تنظیمات</button>
          </form>
        </NativeModal>
      )}
    </div>
  );
}
