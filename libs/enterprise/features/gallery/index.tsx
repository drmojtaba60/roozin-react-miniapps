import { useState, useEffect, useRef, useCallback } from "react";
import {
  Images,
  ImagePlus,
  Trash2,
  Pencil,
  X,
  LayoutGrid,
  Grid3X3,
  List,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FolderOpen,
  CalendarDays,
  ListFilter,
  Layers,
} from "lucide-react";
import { Session } from "../../ui/Session";
import { useRefresh, signalChange, type Scope } from "../../data/profiles";
import { apiError } from "../../data/http";
import {
  galleryApi,
  imageUrl,
  initial,
  type Picture,
} from "../../data/gallery";
import "./gallery.css";
import { BatchUpload } from "./BatchUpload";
import { Viewer } from "./Viewer";
import "./media.css";
const date = (n: number) =>
  new Date(n).toLocaleString("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  });
const fa = (n: number) => n.toLocaleString("fa");
type Mode =
  { kind: "add" } | { kind: "edit" | "delete" | "view"; picture: Picture };
export default function Gallery({ scope }: { scope: Scope }) {
  return (
    <Session scope={scope}>
      {(_, refresh) => <Collection scope={scope} refresh={refresh} />}
    </Session>
  );
}
function Collection({ scope, refresh }: { scope: Scope; refresh: () => void }) {
  const admin = scope === "admin";
  const [batch, setBatch] = useState(false);
  const [viewer, setViewer] = useState<{
    items: Picture[];
    index: number;
    total: number;
  }>();
  const [mode, open] = useState<Mode>(),
    [view, switchView] = useState(admin ? "rows" : "cards"),
    [filters, setFilters] = useState(initial),
    [expanded, toggle] = useState(false);
  const [data, setData] =
      useState<Awaited<ReturnType<typeof galleryApi.list>>>(),
    [busy, setBusy] = useState(true),
    [error, warn] = useState(""),
    [revision, update] = useState(0),
    [notice, notify] = useState("");
  const reload = useCallback(() => update((n) => n + 1), []);
  useRefresh(reload);
  function filter(changes: Partial<typeof initial>) {
    notify("");
    setFilters((old) => ({ ...old, page: 1, ...changes }));
  }
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    warn("");
    const id = setTimeout(async () => {
      try {
        if (filters.from && filters.until && filters.from > filters.until) {
          warn("تاریخ شروع باید پیش از پایان باشد.");
          return;
        }
        const result = await galleryApi.list(scope, filters, controller.signal);
        if (controller.signal.aborted) return;
        const last = Math.max(1, Math.ceil(result.total / filters.size));
        if (last < filters.page) setFilters((old) => ({ ...old, page: last }));
        else setData(result);
      } catch (e) {
        if (!controller.signal.aborted) {
          const failure = apiError(e);
          warn(failure.message);
          if (failure.status === 401) refresh();
        }
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 200);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [scope, filters, revision, refresh]);
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / filters.size));
  const cats = data?.categories ?? [];
  return (
    <div className="photos">
      <div className="photoBanner">
        <Images />
        <div>
          <h1>{admin ? "مدیریت گالری" : "گالری تصاویر"}</h1>
          <p>
            {data
              ? fa(data.total) +
                " تصویر · " +
                fa(cats.length) +
                " دسته در گالری"
              : "در حال دریافت…"}
          </p>
        </div>
        {admin && (
          <div className="flex flex-wrap gap-2 ms-auto">
            <button onClick={() => setBatch(true)}>
              <Images />
              آپلود گروهی
            </button>
            <button onClick={() => open({ kind: "add" })}>
              <ImagePlus />
              افزودن تصویر
            </button>
          </div>
        )}
      </div>
      <div className="photoTools">
        <input
          aria-label="جست‌وجوی نام تصویر"
          type="search"
          maxLength={100}
          placeholder="جست‌وجوی نام تصویر…"
          value={filters.q}
          onChange={(e) => filter({ q: e.target.value })}
        />
        <div className="gallerySelect">
          <FolderOpen />
          <select
            aria-label="دسته‌بندی"
            value={filters.category}
            onChange={(e) => filter({ category: e.target.value })}
          >
            <option value="">همهٔ دسته‌ها</option>
            {[...new Set([...cats, filters.category])]
              .filter(Boolean)
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </select>
          <ChevronDown />
        </div>
        {admin && (
          <>
            <div className="gallerySelect">
              <ListFilter />
              <select
                aria-label="مرتب‌سازی"
                value={filters.sort}
                onChange={(e) => filter({ sort: e.target.value })}
              >
                <option value="created">تاریخ ایجاد</option>
                <option value="updated">تاریخ ویرایش</option>
                <option value="name">نام تصویر</option>
                <option value="category">دسته‌بندی</option>
              </select>
              <ChevronDown />
            </div>
            <button
              aria-label={filters.asc ? "صعودی" : "نزولی"}
              onClick={() => filter({ asc: !filters.asc })}
            >
              {filters.asc ? <ArrowUp /> : <ArrowDown />}
            </button>
            <button aria-expanded={expanded} onClick={() => toggle(!expanded)}>
              <SlidersHorizontal />
              تاریخ{filters.from || filters.until ? " •" : ""}
            </button>
            <div className="flex gap-1">
              {(
                [
                  ["rows", "لیست", List],
                  ["cards", "کارت", LayoutGrid],
                  ["grid", "گرید", Grid3X3],
                ] as const
              ).map(([v, label, Icon]) => (
                <button
                  aria-pressed={view === v}
                  title={label}
                  aria-label={label}
                  key={v}
                  onClick={() => switchView(v)}
                >
                  <Icon />
                </button>
              ))}
            </div>
          </>
        )}
        {admin && expanded && (
          <div className="dateTools">
            <div className="gallerySelect">
              <CalendarDays />
              <select
                aria-label="نوع تاریخ"
                value={Number(filters.modified)}
                onChange={(e) => filter({ modified: e.target.value === "1" })}
              >
                <option value="0">ایجاد</option>
                <option value="1">ویرایش</option>
              </select>
              <ChevronDown />
            </div>
            <label>
              از{" "}
              <input
                type="date"
                value={filters.from}
                onChange={(e) => filter({ from: e.target.value })}
              />
            </label>
            <label>
              تا{" "}
              <input
                type="date"
                value={filters.until}
                onChange={(e) => filter({ until: e.target.value })}
              />
            </label>
          </div>
        )}
        {(filters.q || filters.category || filters.from || filters.until) && (
          <button onClick={() => filter(initial)}>حذف فیلترها</button>
        )}
      </div>
      {notice && <p role="status">{notice}</p>}
      {error ? (
        <div role="alert">
          {error} <button onClick={reload}>تلاش مجدد</button>
        </div>
      ) : busy ? (
        <p role="status">دریافت تصاویر…</p>
      ) : !data?.items.length ? (
        <p className="card">تصویری پیدا نشد.</p>
      ) : (
        <>
          <div className={"photoItems " + view}>
            {data.items.map((p, index) => (
              <article key={p.id}>
                <button
                  className="photoShot"
                  onClick={() =>
                    admin
                      ? open({ kind: "view", picture: p })
                      : setViewer({
                          items: data.items,
                          index,
                          total: data.total,
                        })
                  }
                >
                  <img
                    loading="lazy"
                    src={imageUrl(scope, p, true)}
                    alt={p.name}
                  />
                </button>
                <div className="photoTitle">
                  <small>{p.category}</small>
                  <h2>{p.name}</h2>
                  {view !== "grid" && p.description && <p>{p.description}</p>}
                </div>
                {admin && (
                  <>
                    <div className="photoDates">
                      ایجاد ‌ {date(p.created)}
                      <br />
                      ویرایش ‌ {date(p.updated)}
                    </div>
                    <div className="photoActions">
                      <button
                        aria-label={"ویرایش " + p.name}
                        onClick={() => open({ kind: "edit", picture: p })}
                      >
                        <Pencil />
                      </button>
                      <button
                        aria-label={"حذف " + p.name}
                        onClick={() => open({ kind: "delete", picture: p })}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
          <div className="photoPages">
            <button
              aria-label="صفحه قبل"
              disabled={filters.page <= 1}
              onClick={() => filter({ page: filters.page - 1 })}
            >
              <ChevronRight />
            </button>
            {fa(filters.page)} از {fa(pages)}
            <button
              aria-label="صفحه بعد"
              disabled={filters.page >= pages}
              onClick={() => filter({ page: filters.page + 1 })}
            >
              <ChevronLeft />
            </button>
            {admin && (
              <div className="gallerySelect">
                <Layers />
                <select
                  aria-label="تعداد در صفحه"
                  value={filters.size}
                  onChange={(e) => filter({ size: Number(e.target.value) })}
                >
                  {[6, 12, 24, 48].map((n) => (
                    <option value={n} key={n}>
                      {fa(n)} تصویر
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            )}
          </div>
        </>
      )}
      {batch && (
        <BatchUpload
          categories={cats}
          close={() => setBatch(false)}
          saved={() => {
            setFilters({ ...initial });
            signalChange();
            reload();
          }}
        />
      )}
      {viewer && (
        <Viewer
          {...viewer}
          filters={filters}
          close={() => setViewer(undefined)}
        />
      )}
      {mode && (
        <Editor
          mode={mode}
          categories={cats}
          scope={scope}
          close={() => open(undefined)}
          done={() => {
            if (mode.kind === "add") setFilters({ ...initial });
            notify(
              mode.kind === "delete" ? "تصویر حذف شد." : "تصویر ذخیره شد.",
            );
            open(undefined);
            signalChange();
            reload();
          }}
          refresh={refresh}
        />
      )}
    </div>
  );
}
function Editor({
  mode,
  categories,
  scope,
  done,
  close,
  refresh,
}: {
  mode: Mode;
  categories: string[];
  scope: Scope;
  done: () => void;
  close: () => void;
  refresh: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [file, choose] = useState<File>(),
    [url, preview] = useState("");
  const p = mode.kind === "add" ? undefined : mode.picture;
  const viewing = mode.kind === "view",
    removing = mode.kind === "delete";
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!file) {
      preview("");
      return;
    }
    const src = URL.createObjectURL(file);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <dialog
      ref={ref}
      className="photoDialog"
      aria-labelledby="galleryTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || viewing) return;
          const fields = new FormData(e.currentTarget);
          const input = {
            name: String(fields.get("name")),
            category: String(fields.get("category")),
            description: String(fields.get("description")),
          };
          wait(true);
          warn("");
          try {
            if (mode.kind === "delete") await galleryApi.remove(mode.picture);
            else if (mode.kind === "edit")
              await galleryApi.edit(mode.picture, input);
            else if (file) await galleryApi.add(input, file);
            else return;
            done();
          } catch (err) {
            const failure = apiError(err);
            warn(failure.message);
            if (failure.status === 401) refresh();
          } finally {
            wait(false);
          }
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="galleryTitle">
            {viewing
              ? p?.name
              : removing
                ? "حذف تصویر"
                : p
                  ? "ویرایش اطلاعات"
                  : "تصویر جدید"}
          </h2>
          <button
            disabled={busy}
            type="button"
            aria-label="بستن"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {!p && (
          <label>
            تصویر JPG، PNG یا WebP تا ۲ مگابایت
            <input
              required
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const item = e.target.files?.[0];
                warn("");
                if (item && item.size > 2097152) {
                  e.target.value = "";
                  choose(undefined);
                  warn("حجم فایل بیشتر از ۲ مگابایت است.");
                  return;
                }
                choose(item);
              }}
            />
          </label>
        )}
        {(p || url) && (
          <img
            className={viewing ? "full" : ""}
            src={p ? imageUrl(scope, p, !viewing) : url}
            alt={p?.name ?? "پیش‌نمایش"}
          />
        )}
        {viewing ? (
          <>
            <small>{p?.category}</small>
            <p>{p?.description}</p>
          </>
        ) : removing ? (
          <p>«{p?.name}» برای همهٔ کاربران حذف می‌شود. ادامه می‌دهید؟</p>
        ) : (
          <>
            <label>
              نام تصویر
              <input
                name="name"
                required
                maxLength={100}
                defaultValue={p?.name}
              />
            </label>
            <label>
              دسته‌بندی
              <input
                name="category"
                required
                maxLength={50}
                list="photoCats"
                placeholder="انتخاب یا نوشتن دستهٔ جدید"
                defaultValue={p?.category}
              />
            </label>
            <datalist id="photoCats">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <label>
              توضیحات
              <textarea
                name="description"
                rows={2}
                maxLength={500}
                defaultValue={p?.description}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {!viewing && (
          <button className={removing ? "danger" : "primary"} disabled={busy}>
            {busy
              ? "در حال ثبت…"
              : removing
                ? "تأیید حذف"
                : p
                  ? "ذخیره تغییرات"
                  : "آپلود و انتشار"}
          </button>
        )}
      </form>
    </dialog>
  );
}
