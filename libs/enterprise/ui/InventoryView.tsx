import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  FolderOpen,
  ChevronDown,
  ChevronLeft,
  ShoppingBag,
  Boxes,
  Headphones,
  Watch,
  Keyboard,
  Speaker,
  LampDesk,
  Camera,
  Search,
  RefreshCw,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
  Plus,
  PenLine,
} from "lucide-react";
import {
  branch,
  fetchCatalog,
  trail,
  searchText,
  type Catalog,
  type Category,
  type Product,
} from "../data/inventory";
import { money } from "../data/model";
import { api, apiError, useRefresh } from "../data/profiles";
import { useGrabRail } from "./useGrabRail";
import "./products.css";
const icons = [Headphones, Watch, Keyboard, Speaker, LampDesk, Camera];
const fa = (n: number) => n.toLocaleString("fa");
export function useInventory(admin: boolean, enabled = true) {
  const [data, set] = useState<Catalog>(),
    [error, warn] = useState(""),
    [version, bump] = useState(0);
  const reload = useCallback(() => bump((i) => i + 1), []);
  useRefresh(reload);
  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    async function load() {
      try {
        const next = await fetchCatalog(admin, ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(next);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [version, enabled, admin]);
  return { data, error, reload };
}
export function Art({
  item,
  admin = false,
}: {
  item: Product;
  admin?: boolean;
}) {
  const Icon = icons[item.id] ?? ShoppingBag;
  const [broken, fail] = useState<number>();
  return (
    <div className="skuArt" data-tone={item.id % 5}>
      {item.image && item.image !== broken ? (
        <img
          loading="lazy"
          src={
            api + (admin ? "admin/gallery/" : "catalog/images/") + item.image
          }
          alt={item.title}
          onError={() => fail(item.image!)}
        />
      ) : (
        <Icon />
      )}
    </div>
  );
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="skuSheet"
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="skuLine">
        <h2>{title}</h2>
        <button aria-label="بستن" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
type Actions = {
  category: (parent: number | null, value?: Category) => void;
  product: (parent: number | null, value?: Product) => void;
};
export function InventoryView({
  catalog,
  controls,
  manage,
}: {
  catalog: ReturnType<typeof useInventory>;
  controls?: (id: number) => ReactNode;
  manage?: Actions;
}) {
  const [selected, select] = useState<number | null>(null),
    [q, search] = useState(""),
    [sort, order] = useState("default"),
    [status, filter] = useState("all"),
    [list, layout] = useState(false),
    [folded, fold] = useState<number[]>([]),
    [tree, show] = useState(false),
    [detail, inspect] = useState<number>(),
    [limit, more] = useState(12);
  const grab = useGrabRail();
  const chips = useGrabRail();
  const { data, error, reload } = catalog;
  if (!data)
    return (
      <div className="card">
        {error || "در حال دریافت کاتالوگ…"}
        {error && <button onClick={reload}>تلاش مجدد</button>}
      </div>
    );
  const { products, categories } = data;
  const current = categories.find((c) => c.id === selected)?.id ?? null;
  const path = trail(categories, current);
  const children = categories.filter((c) => c.parent === current);
  const ids = branch(categories, current);
  const counts = new Map<number, number>();
  const paths = new Map(categories.map((c) => [c.id, trail(categories, c.id)]));
  for (const p of products)
    for (const c of paths.get(p.category)!)
      counts.set(c.id, (counts.get(c.id) ?? 0) + 1);
  const live = (p: Product) =>
    p.active && paths.get(p.category)!.every((c) => c.active);
  const rows = products.filter(
    (p) =>
      ids.has(p.category) &&
      searchText(
        [
          p.title,
          p.sku,
          p.description,
          ...paths.get(p.category)!.map((c) => c.name),
        ].join(" "),
      ).includes(searchText(q)) &&
      (status === "all" ||
        (status === "available" && p.stock > 0) ||
        (status === "out" && !p.stock) ||
        (status === "low" && p.stock > 0 && p.stock <= 5) ||
        (status === "hidden" && !live(p))),
  );
  if (sort === "title")
    rows.sort((a, b) => a.title.localeCompare(b.title, "fa"));
  if (sort === "cheap" || sort === "expensive")
    rows.sort((a, b) => (a.price - b.price) * (sort === "cheap" ? 1 : -1));
  if (sort === "stock") rows.sort((a, b) => a.stock - b.stock);
  const active = products.find((p) => p.id === detail);
  function pick(id: number | null) {
    select(id);
    if (!manage) show(false);
    more(12);
    search("");
    filter("all");
    fold((old) => old.filter((i) => i !== id));
  }
  function nodes(parent: number | null): ReactNode {
    return categories
      .filter((c) => c.parent === parent)
      .map((c) => {
        const group = categories.some((x) => x.parent === c.id),
          closed = folded.includes(c.id);
        return (
          <li key={c.id}>
            <div className="skuNode" data-active={current === c.id}>
              {group ? (
                <button
                  aria-label={"شاخه " + c.name}
                  aria-expanded={!closed}
                  onClick={() =>
                    fold((old) =>
                      closed ? old.filter((i) => i !== c.id) : [...old, c.id],
                    )
                  }
                >
                  {closed ? <ChevronLeft /> : <ChevronDown />}
                </button>
              ) : (
                <span />
              )}
              <button className="skuPick" onClick={() => pick(c.id)}>
                {c.name}
                {!c.active && " · پنهان"}
                <small>{fa(counts.get(c.id) ?? 0)}</small>
              </button>
              {manage && (
                <button
                  aria-label={"ویرایش " + c.name}
                  onClick={() => manage.category(parent, c)}
                >
                  <PenLine />
                </button>
              )}
            </div>
            {group && !closed && <ul>{nodes(c.id)}</ul>}
          </li>
        );
      });
  }
  return (
    <div className="skuHub">
      {error && <p role="alert">{error}</p>}
      <div className="skuHead">
        <Boxes />
        <div>
          <h1>{manage ? "مدیریت محصولات" : "کاوش در محصولات"}</h1>
          <p>
            {fa(products.length)} محصول ‌ · ‌ {fa(categories.length)} دسته
          </p>
        </div>
        {manage && (
          <div className="skuLine">
            <button onClick={() => manage.category(null)}>
              <FolderOpen />
              دسته جدید
            </button>
            <button
              className="skuMain"
              disabled={!categories.length}
              onClick={() => manage.product(current)}
            >
              <Plus />
              محصول جدید
            </button>
          </div>
        )}
      </div>
      {manage && (
        <div className="skuKpi">
          {[
            ["منتشرشده", products.filter(live).length],
            [
              "رو به اتمام",
              products.filter((p) => p.stock > 0 && p.stock <= 5).length,
            ],
            ["ناموجود", products.filter((p) => !p.stock).length],
          ].map(([label, n]) => (
            <div key={label}>
              <b>{fa(Number(n))}</b>
              {label}
            </div>
          ))}
        </div>
      )}
      <div className="skuTools">
        <label>
          <Search />
          <input
            type="search"
            aria-label="جست‌وجوی کالا"
            placeholder="نام، دسته یا کد کالا…"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              more(12);
            }}
          />
        </label>
        <select
          aria-label="مرتب‌سازی"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="default">پیش‌فرض</option>
          <option value="cheap">ارزان‌ترین</option>
          <option value="expensive">گران‌ترین</option>
          <option value="title">نام کالا</option>
          <option value="stock">کمترین موجودی</option>
        </select>
        <select
          aria-label="فیلتر وضعیت"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="all">همه وضعیت‌ها</option>
          <option value="available">موجود</option>
          <option value="out">ناموجود</option>
          {manage && (
            <>
              <option value="low">رو به اتمام</option>
              <option value="hidden">پنهان</option>
            </>
          )}
        </select>
        <button
          className="skuToggle"
          onClick={() => show(!tree)}
          aria-expanded={tree}
        >
          <SlidersHorizontal />
          دسته‌ها
        </button>
        <button aria-label="تغییر نما" onClick={() => layout(!list)}>
          {list ? <LayoutGrid /> : <List />}
        </button>
        <button aria-label="بازخوانی کالاها" onClick={reload}>
          <RefreshCw />
        </button>
      </div>
      <div className="skuLayout">
        <section className="skuTree" data-show={tree}>
          <h2>دسته‌بندی‌ها</h2>
          <button
            className="skuAll"
            aria-pressed={current === null}
            onClick={() => pick(null)}
          >
            همه محصولات · {fa(products.length)}
          </button>
          <ul>{nodes(null)}</ul>
          {manage && (
            <button className="skuAll" onClick={() => manage.category(current)}>
              <Plus />
              {current ? "افزودن زیردسته" : "افزودن دسته اصلی"}
            </button>
          )}
        </section>
        <div className="skuMainArea">
          {!manage && children.length > 0 && (
            <div className="skuBranches" key={current ?? "root"} {...chips}>
              {children.map((c) => (
                <button key={c.id} onClick={() => pick(c.id)}>
                  <FolderOpen />
                  {c.name}
                  <small>{fa(counts.get(c.id) ?? 0)}</small>
                </button>
              ))}
            </div>
          )}
          <div className="skuTrail" {...grab}>
            <button onClick={() => pick(null)}>همه</button>
            {path.map((c) => (
              <button key={c.id} onClick={() => pick(c.id)}>
                <ChevronLeft />
                {c.name}
              </button>
            ))}
            <small>{fa(rows.length)} نتیجه</small>
          </div>
          <div className={"skuGrid" + (list ? " skuList" : "")}>
            {rows.slice(0, limit).map((p) => (
              <article key={p.id} className="skuCard">
                <button className="skuOpen" onClick={() => inspect(p.id)}>
                  <Art item={p} admin={!!manage} />
                  <span>
                    <small>
                      {paths.get(p.category)!.at(-1)?.name} · <bdi>{p.sku}</bdi>
                    </small>
                    <strong>{p.title}</strong>
                  </span>
                </button>
                <div className="skuFoot">
                  <small
                    data-stock={
                      !live(p)
                        ? "hidden"
                        : !p.stock
                          ? "out"
                          : p.stock <= 5
                            ? "low"
                            : "ok"
                    }
                  >
                    {!live(p)
                      ? "پنهان"
                      : !p.stock
                        ? "ناموجود"
                        : manage || p.stock <= 5
                          ? fa(p.stock) + " عدد"
                          : "موجود"}
                  </small>
                  <b>{money(p.price)}</b>
                  {manage ? (
                    <button onClick={() => manage.product(current, p)}>
                      <PenLine />
                      ویرایش
                    </button>
                  ) : controls ? (
                    controls(p.id)
                  ) : (
                    <button onClick={() => inspect(p.id)}>جزئیات</button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!rows.length && (
            <div className="skuEmpty">
              <ShoppingBag />{" "}
              {products.length
                ? "محصولی با این مشخصات پیدا نشد."
                : "هنوز محصولی ثبت نشده است."}
              <button onClick={() => pick(null)}>نمایش همه</button>
            </div>
          )}
          {rows.length > limit && (
            <button onClick={() => more(limit + 12)}>محصولات بیشتر</button>
          )}
        </div>
      </div>
      {active && (
        <Sheet title={active.title} close={() => inspect(undefined)}>
          <Art item={active} admin={!!manage} />
          <p>
            {paths
              .get(active.category)!
              .map((c) => c.name)
              .join(" / ")}{" "}
            · <bdi>{active.sku}</bdi>
          </p>
          <p>{active.description}</p>
          <div className="skuLine">
            <b>{money(active.price)}</b>
            <span>
              {active.stock ? fa(active.stock) + " عدد موجود" : "ناموجود"}
            </span>
            {controls?.(active.id)}
          </div>
        </Sheet>
      )}
    </div>
  );
}
export default function Products() {
  const catalog = useInventory(false);
  return <InventoryView catalog={catalog} />;
}
