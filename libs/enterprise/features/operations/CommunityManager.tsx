import { useEffect, useState } from "react";
import { Session } from "../../ui/Session";
import { ChapterCard, Voice } from "../../ui/Community";
import { apiError, signalChange } from "../../data/profiles";
import {
  states,
  readCommunity,
  moderate,
  saveAbout,
  type Review,
  type Chapter,
  type About,
} from "../../data/community";
export default function CommunityManager() {
  return <Session scope="admin">{(user) => <Manager key={user.id} />}</Session>;
}
function Manager() {
  const [reviews, list] = useState<Review[]>([]),
    [page, set] = useState<About>(),
    [tab, switchTo] = useState(false),
    [filter, choose] = useState(""),
    [index, select] = useState(0),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [note, notify] = useState(""),
    [revision, rev] = useState(0),
    [dirty, mark] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      lock(true);
      try {
        const data = await readCommunity(true, ctrl.signal);
        if (!ctrl.signal.aborted) {
          list(data.reviews);
          set(data.about);
          select(0);
          mark(false);
          warn("");
          notify("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      } finally {
        if (!ctrl.signal.aborted) lock(false);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [revision]);
  async function save(action: () => Promise<void>) {
    lock(true);
    warn("");
    notify("");
    try {
      await action();
      signalChange();
      notify("تغییرات ذخیره شد.");
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      lock(false);
    }
  }
  function decision(r: Review, state: "delete" | "published" | "hidden") {
    if (state === "delete" && !confirm("این نظر برای همیشه حذف شود؟")) return;
    void save(async () => {
      await moderate(r, state);
      list((old) =>
        state === "delete"
          ? old.filter((v) => v.id !== r.id)
          : old.map((v) =>
              v.id === r.id ? { ...v, state, version: v.version + 1 } : v,
            ),
      );
    });
  }
  const chapters = page?.chapters ?? [],
    current = chapters[index];
  function change(next: Chapter[]) {
    if (page) {
      set({ ...page, chapters: next });
      mark(true);
      notify("");
    }
  }
  function edit(patch: Partial<Chapter>) {
    change(chapters.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }
  function move(to: number) {
    const next = chapters.slice();
    next.splice(to, 0, ...next.splice(index, 1));
    change(next);
    select(to);
  }
  const filtered = reviews.filter((r) => !filter || r.state === filter);
  return (
    <fieldset disabled={busy} className="communityAdmin">
      <div className="communityBar">
        <button aria-pressed={!tab} onClick={() => switchTo(false)}>
          نظرات کاربران
        </button>
        <button aria-pressed={tab} onClick={() => switchTo(true)}>
          دربارهٔ ما
        </button>
        <button
          onClick={() => {
            if (!dirty || confirm("تغییرات ذخیره‌نشده کنار گذاشته شود؟"))
              rev((i) => i + 1);
          }}
        >
          بازخوانی
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {note && <p role="status">{note}</p>}
      {!tab ? (
        <>
          <div className="communityBar">
            <select
              aria-label="وضعیت نظر"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">همهٔ نظرات</option>
              {Object.entries(states).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
            <small>
              {reviews
                .filter((r) => r.state === "pending")
                .length.toLocaleString("fa")}{" "}
              نظر در انتظار بررسی
            </small>
          </div>
          <div className="reviewQueue">
            {filtered.map((r) => (
              <section key={r.id}>
                <Voice review={r} />
                <small>{states[r.state]}</small>
                <div className="communityBar">
                  {r.state !== "published" && (
                    <button
                      className="primary"
                      onClick={() => decision(r, "published")}
                    >
                      تأیید و انتشار
                    </button>
                  )}
                  {r.state !== "hidden" && (
                    <button onClick={() => decision(r, "hidden")}>
                      پنهان‌کردن
                    </button>
                  )}
                  <button onClick={() => decision(r, "delete")}>حذف</button>
                </div>
              </section>
            ))}
          </div>
          {!busy && !filtered.length && <p>نظری در این بخش نیست.</p>}
        </>
      ) : (
        page && (
          <>
            <div className="communityBar">
              {chapters.map((c, i) => (
                <button
                  key={i}
                  aria-pressed={i === index}
                  onClick={() => select(i)}
                >
                  {(i + 1).toLocaleString("fa")} · {c.title || "بدون عنوان"}
                  {!c.visible && " (پنهان)"}
                </button>
              ))}
              <button
                disabled={chapters.length >= 12}
                onClick={() => {
                  change([
                    ...chapters,
                    { title: "", body: "", theme: "sea", visible: true },
                  ]);
                  select(chapters.length);
                }}
              >
                ＋ فصل جدید
              </button>
            </div>
            {current && (
              <>
                <ChapterCard chapter={current} index={index} />
                <div className="voiceForm">
                  <label>
                    عنوان فصل
                    <input
                      maxLength={50}
                      value={current.title}
                      onChange={(e) => edit({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    متن فصل
                    <textarea
                      rows={4}
                      maxLength={400}
                      value={current.body}
                      onChange={(e) => edit({ body: e.target.value })}
                    />
                  </label>
                  <div className="communityBar">
                    <select
                      aria-label="طرح فصل"
                      value={current.theme}
                      onChange={(e) =>
                        edit({ theme: e.target.value as Chapter["theme"] })
                      }
                    >
                      <option value="sea">موج</option>
                      <option value="sky">مدار</option>
                      <option value="sun">خورشید</option>
                    </select>
                    <label>
                      <input
                        type="checkbox"
                        checked={current.visible}
                        onChange={(e) => edit({ visible: e.target.checked })}
                      />{" "}
                      نمایش عمومی
                    </label>
                    <button
                      disabled={index === 0}
                      onClick={() => move(index - 1)}
                    >
                      انتقال به قبل
                    </button>
                    <button
                      disabled={index === chapters.length - 1}
                      onClick={() => move(index + 1)}
                    >
                      انتقال به بعد
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("فصل حذف شود؟")) {
                          change(chapters.filter((_, i) => i !== index));
                          select(Math.max(0, index - 1));
                        }
                      }}
                    >
                      حذف فصل
                    </button>
                  </div>
                </div>
              </>
            )}
            <button
              className="primary"
              disabled={!dirty}
              onClick={() => {
                const invalid = chapters.findIndex(
                  (c) => !c.title.trim() || !c.body.trim(),
                );
                if (invalid >= 0) {
                  select(invalid);
                  warn("عنوان و متن فصل را کامل کنید.");
                  return;
                }
                void save(async () => {
                  await saveAbout(page);
                  set({ ...page, version: page.version + 1 });
                  mark(false);
                });
              }}
            >
              ذخیره و انتشار دربارهٔ ما
            </button>
          </>
        )
      )}
    </fieldset>
  );
}
