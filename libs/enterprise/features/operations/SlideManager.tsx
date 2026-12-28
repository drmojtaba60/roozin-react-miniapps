import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Trash2, GalleryHorizontal } from "lucide-react";
import { Session } from "../../ui/Session";
import { Carousel } from "../../ui/HomeSlides";
import {
  galleryApi,
  imageUrl,
  initial,
  type Picture,
} from "../../data/gallery";
import {
  readDeck,
  publish,
  moveSlide,
  slideImage,
  type Deck,
  type Slide,
  type Panel,
} from "../../data/slides";
import { apiError, signalChange } from "../../data/profiles";
export default function SlideManager() {
  return <Session scope="admin">{(user) => <Editor key={user.id} />}</Session>;
}
function Editor() {
  const [deck, set] = useState<Deck>(),
    [index, select] = useState(0),
    [revision, reload] = useState(0),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [note, notify] = useState(""),
    [panel, preview] = useState<Panel>("customer");
  const [galleryRevision, refreshGallery] = useState(0);
  const [pics, show] = useState<Picture[]>([]),
    [query, search] = useState(""),
    [page, turn] = useState(1),
    [total, count] = useState(0),
    [galleryError, report] = useState(""),
    [replace, swap] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      try {
        const next = await readDeck("admin", ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(next);
          select(0);
          warn("");
          notify("");
          swap(false);
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [revision]);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await galleryApi.list(
          "admin",
          { ...initial, page, q: query, size: 8 },
          ctrl.signal,
        );
        if (!ctrl.signal.aborted) {
          show(result.items);
          count(result.total);
          report("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) report(apiError(e).message);
      }
    }, 200);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [page, query, revision, galleryRevision]);
  function reset() {
    if (!deck || confirm("نسخه سرور جایگزین تغییرات ذخیره‌نشده شود؟"))
      reload((i) => i + 1);
  }
  if (!deck)
    return (
      <div>
        {error || "دریافت اسلایدها…"}
        <button onClick={reset}>تازه‌سازی</button>
      </div>
    );
  const items = deck.slides,
    current = items[index],
    visible = items.filter(
      (s) => s.enabled && (s.audience === "both" || s.audience === panel),
    );
  function update(change: Partial<Deck>) {
    set((old) => old && { ...old, ...change });
    notify("");
  }
  function edit(change: Partial<Slide>) {
    update({
      slides: items.map((s, i) => (i === index ? { ...s, ...change } : s)),
    });
  }
  function move(to: number) {
    update({ slides: moveSlide(items, index, to) });
    select(to);
  }
  async function save() {
    if (!deck) return;
    if (items.some((s) => !s.title.trim())) {
      warn("برای تمام اسلایدها عنوان بنویسید.");
      return;
    }
    if (
      !visible.length &&
      !items.some((s) => s.enabled) &&
      !confirm("اسلایدشو از هر دو صفحهٔ خانه برداشته شود؟")
    )
      return;
    lock(true);
    warn("");
    notify("");
    try {
      await publish(deck);
      set({ ...deck, version: deck.version + 1 });
      notify("تغییرات منتشر شد.");
      signalChange();
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      lock(false);
    }
  }
  return (
    <fieldset disabled={busy} className="slideStudio">
      <div className="slideLine">
        <GalleryHorizontal />
        <h1>اسلایدشوی خانه</h1>
        <button onClick={reset}>بازخوانی</button>
        <button className="primary" onClick={save}>
          {busy ? "در حال ذخیره…" : "انتشار تغییرات"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {note && <p role="status">{note}</p>}
      <div className="slideLine">
        <strong>پیش‌نمایش</strong>
        <button
          aria-pressed={panel === "customer"}
          onClick={() => preview("customer")}
        >
          وب
        </button>
        <button aria-pressed={panel === "pwa"} onClick={() => preview("pwa")}>
          همراه
        </button>
        <label>
          زمان هر اسلاید{" "}
          <select
            value={deck.seconds}
            onChange={(e) => update({ seconds: +e.target.value })}
          >
            {Array.from({ length: 18 }, (_, i) => (
              <option value={i + 3} key={i}>
                {(i + 3).toLocaleString("fa")} ثانیه
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="slidePreview" data-panel={panel}>
        {visible.length ? (
          <Carousel
            key={panel + visible.map((s) => s.imageId).join("-")}
            panel="admin"
            deck={{ ...deck, slides: visible }}
          />
        ) : (
          <p>اسلاید فعالی برای این پنل وجود ندارد.</p>
        )}
      </div>
      <div className="slideTools">
        <section>
          <h2>ترتیب و محتوای اسلایدها</h2>
          <div className="slideStrip">
            {items.map((s, i) => (
              <button
                key={i}
                aria-pressed={i === index}
                onClick={() => {
                  select(i);
                  swap(false);
                }}
              >
                <img
                  src={slideImage("admin", s.imageId) + "?thumb=true"}
                  alt=""
                />
                {(i + 1).toLocaleString("fa")} · {s.title}
                {!s.enabled && " (خاموش)"}
              </button>
            ))}
          </div>
          {current ? (
            <div className="grid gap-3">
              <div className="slideLine">
                <button
                  disabled={index === 0}
                  onClick={() => move(index - 1)}
                  aria-label="انتقال به قبل"
                >
                  <ArrowUp />
                </button>
                <button
                  disabled={index === items.length - 1}
                  onClick={() => move(index + 1)}
                  aria-label="انتقال به بعد"
                >
                  <ArrowDown />
                </button>
                <button onClick={() => swap(!replace)} aria-pressed={replace}>
                  تعویض تصویر
                </button>
                <button
                  aria-label="حذف اسلاید"
                  onClick={() => {
                    if (confirm("این اسلاید از فهرست حذف شود؟")) {
                      update({ slides: items.filter((_, i) => i !== index) });
                      select(Math.max(0, index - 1));
                      swap(false);
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              <label>
                عنوان
                <input
                  value={current.title}
                  maxLength={60}
                  onChange={(e) => edit({ title: e.target.value })}
                />
              </label>
              <label>
                توضیحات
                <textarea
                  maxLength={140}
                  value={current.subtitle}
                  onChange={(e) => edit({ subtitle: e.target.value })}
                />
              </label>
              <div className="slideLine">
                <select
                  aria-label="محل نمایش"
                  value={current.audience}
                  onChange={(e) =>
                    edit({ audience: e.target.value as Slide["audience"] })
                  }
                >
                  <option value="both">هر دو پنل</option>
                  <option value="customer">فقط وب</option>
                  <option value="pwa">فقط همراه</option>
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={current.enabled}
                    onChange={(e) => edit({ enabled: e.target.checked })}
                  />{" "}
                  فعال
                </label>
              </div>
            </div>
          ) : (
            <p>با انتخاب تصویر از گالری شروع کنید.</p>
          )}
        </section>
        <section>
          <h2>
            {replace ? "تصویر جایگزین را انتخاب کنید" : "افزودن از گالری"} ·{" "}
            {items.length.toLocaleString("fa")} از ۱۲
          </h2>
          <p>
            تصویر فعال برای همهٔ بازدیدکنندگان عمومی است. حذف تصویر از گالری،
            اسلاید مرتبط را هم حذف می‌کند.
          </p>
          <a href="/admin/gallery/" target="_blank" rel="noreferrer">
            آپلود تصویر در گالری ↗
          </a>
          <input
            type="search"
            placeholder="جست‌وجوی تصویر…"
            aria-label="جست‌وجوی تصویر"
            maxLength={100}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              turn(1);
            }}
          />
          {galleryError && <p role="alert">{galleryError}</p>}
          <div className="slideGrid">
            {pics.map((pic) => (
              <button
                key={pic.id}
                disabled={!replace && items.length >= 12}
                onClick={() => {
                  if (replace) {
                    edit({ imageId: pic.id });
                    swap(false);
                  } else {
                    update({
                      slides: [
                        ...items,
                        {
                          imageId: pic.id,
                          title: pic.name.slice(0, 60),
                          subtitle: pic.description.slice(0, 140),
                          enabled: true,
                          audience: "both",
                        },
                      ],
                    });
                    select(items.length);
                  }
                }}
              >
                <img src={imageUrl("admin", pic, true)} alt="" />
                {pic.name}
              </button>
            ))}
          </div>
          <div className="slideLine">
            <button disabled={page === 1} onClick={() => turn(page - 1)}>
              قبلی
            </button>
            <button disabled={page * 8 >= total} onClick={() => turn(page + 1)}>
              بعدی
            </button>
            <button
              onClick={() => {
                refreshGallery((v) => v + 1);
              }}
            >
              تازه‌سازی گالری
            </button>
          </div>
        </section>
      </div>
    </fieldset>
  );
}
