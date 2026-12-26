import { useState } from "react";
import { Scale } from "lucide-react";
import {
  Stories,
  Showroom,
  Compare,
  Reviews,
  Shipping,
  Help,
  Rail,
} from "./Showroom";
import {
  ShoppingCart,
  Store,
  Search,
  Heart,
  Truck,
  ShieldCheck,
  RotateCcw,
  Star,
  Plus,
  Minus,
  Trash2,
  Package,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
} from "lucide-react";
import { canEdit } from "../../shared/storage";
import { NativeModal } from "../../shared/ui/NativeModal";
import { catalog, image, alternate, initial, useShop } from "./store";
import {
  normalize,
  summary,
  sale,
  type Product,
  recentViews,
  addComparison,
} from "./model";
import "./shop.css";

const fmt = (n: number) => n.toLocaleString("fa-IR");
const money = (n: number) => fmt(n) + " تومان";
const categories = [...new Set(catalog.map((p) => p.category))];
const promos = [catalog[1], catalog[0], catalog[3]];
function Price({ p }: { p: Product }) {
  return (
    <div className="shPrice">
      {p.stock ? (
        <>
          {p.off > 0 && (
            <>
              <span>{fmt(p.off)}٪</span>
              <del>{fmt(p.price)}</del>
            </>
          )}
          <strong>{money(sale(p))}</strong>
        </>
      ) : (
        "ناموجود"
      )}
    </div>
  );
}
export default function Shop() {
  const { items, storage, save } = useShop();
  const state = items[0] ?? initial;
  const { favorites, cart, orders } = state;
  const [panel, open] = useState<
    | "cart"
    | "checkout"
    | "orders"
    | "success"
    | "detail"
    | "compare"
    | "help"
    | null
  >(null);
  const [chosen, select] = useState(""),
    [second, flip] = useState(false);
  const [recent, remember] = useState<string[]>([]);
  const [ids, compare] = useState<string[]>([]);
  function comparison(p?: Product) {
    if (p) compare(addComparison(ids, p.id));
    open("compare");
  }
  function filter(key: string) {
    clear();
    if (key === "budget") limit(1000000);
    else if (key === "off") {
      offer(true);
      order("off");
    } else if (key === "score") {
      available(true);
      order("score");
    } else category(key);
    document.querySelector(".shTop")?.scrollIntoView();
  }
  const [query, search] = useState(""),
    [cat, category] = useState(""),
    [sort, order] = useState("default"),
    [onlyFav, star] = useState(false),
    [onlyStock, available] = useState(false),
    [deals, offer] = useState(false),
    [max, limit] = useState(4000000);
  const [express, fast] = useState(false),
    [destination, address] = useState("خانه · تهران"),
    [slide, rotate] = useState(0);
  const products = catalog.map((p) => ({
    ...p,
    stock: Math.max(
      0,
      p.stock - orders.reduce((n, o) => n + (o.quantities[p.id] ?? 0), 0),
    ),
  }));
  const promo = products.find((p) => p.id === promos[slide].id)!;
  const product = products.find((p) => p.id === chosen);
  const bill = summary(products, cart, express);
  function update(change: Partial<typeof state>) {
    save({ ...state, ...change });
  }
  function quantity(p: Product, n: number) {
    const next = { ...cart };
    if (n <= 0) delete next[p.id];
    else next[p.id] = Math.min(p.stock, n);
    update({ cart: next });
  }
  function favorite(p: Product) {
    const liked = favorites.includes(p.id);
    return (
      <button
        className="shHeart"
        aria-label={"علاقه‌مندی " + p.title}
        aria-pressed={liked}
        onClick={() =>
          update({
            favorites: liked
              ? favorites.filter((id) => id !== p.id)
              : [...favorites, p.id],
          })
        }
      >
        <Heart fill={liked ? "currentColor" : "none"} />
      </button>
    );
  }
  function counter(p: Product) {
    const n = cart[p.id] ?? 0;
    return n ? (
      <div className="shCounter">
        <button
          aria-label={"افزایش " + p.title}
          disabled={n >= p.stock}
          onClick={() => quantity(p, n + 1)}
        >
          <Plus />
        </button>
        {fmt(n)}
        <button
          aria-label={"کاهش " + p.title}
          onClick={() => quantity(p, n - 1)}
        >
          {n === 1 ? <Trash2 /> : <Minus />}
        </button>
      </div>
    ) : (
      <button
        disabled={!p.stock}
        className="shBuy"
        onClick={() => quantity(p, 1)}
      >
        <Plus />
        {p.stock ? "افزودن به سبد" : "ناموجود"}
      </button>
    );
  }
  function detail(p: Product) {
    remember((prev) => recentViews(prev, p.id));
    select(p.id);
    flip(false);
    open("detail");
  }
  function clear() {
    category("");
    search("");
    star(false);
    available(false);
    offer(false);
    limit(4000000);
    order("default");
  }
  function submit() {
    if (!bill.count || panel !== "checkout") return;
    const record = {
      id: crypto.randomUUID(),
      created: Date.now(),
      total: bill.total,
      express,
      destination,
      quantities: Object.fromEntries(
        bill.rows.map(({ p, qty }) => [p.id, qty]),
      ),
    };
    update({ cart: {}, orders: [record, ...orders] });
    open("success");
    fast(false);
  }
  const results = products
    .filter(
      (p) =>
        (!cat || cat === p.category) &&
        (!onlyFav || favorites.includes(p.id)) &&
        (!onlyStock || p.stock) &&
        (!deals || p.off) &&
        sale(p) <= max &&
        normalize(p.title + p.category + p.details).includes(normalize(query)),
    )
    .sort(
      (a, b) =>
        Number(!a.stock) - Number(!b.stock) ||
        (sort === "low"
          ? sale(a) - sale(b)
          : sort === "high"
            ? sale(b) - sale(a)
            : sort === "score"
              ? b.rating - a.rating
              : sort === "off"
                ? b.off - a.off
                : 0),
    );
  const home =
    !query && !cat && !onlyFav && !onlyStock && !deals && max === 4000000;
  if (!canEdit(storage.phase))
    return (
      <div role="status">
        {storage.phase === "loading" ? (
          "در حال آماده‌سازی فروشگاه…"
        ) : (
          <button onClick={storage.retry}>
            مشکل خواندن فروشگاه · تلاش دوباره
          </button>
        )}
      </div>
    );
  return (
    <div className="shop" dir="rtl">
      <div className="shNotice">
        فروشگاه آزمایشی · کالاها و قیمت‌ها نمونه‌اند و هیچ پرداخت یا ارسالی
        انجام نمی‌شود.
      </div>
      {storage.phase === "unsaved" && (
        <button role="alert" onClick={storage.retry}>
          ذخیره در مرورگر انجام نشد · تلاش دوباره
        </button>
      )}
      <div className="shTop">
        <button className="shLogo" onClick={clear}>
          <Store />
          روزین‌کالا
        </button>
        <label className="shSearch">
          <Search />
          <input
            aria-label="جستجوی کالا"
            type="search"
            placeholder="جستجو در روزین‌کالا…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button onClick={() => comparison()} aria-label="مقایسه">
          <Scale />
          {ids.length ? fmt(ids.length) : null}
        </button>
        <button onClick={() => open("orders")} aria-label="سفارش‌های من">
          <Package />
          <span>سفارش‌ها</span>
        </button>
        <button
          aria-label="علاقه‌مندی‌ها"
          aria-pressed={onlyFav}
          onClick={() => {
            clear();
            star(!onlyFav);
          }}
        >
          <Heart fill={onlyFav ? "currentColor" : "none"} />
        </button>
        <button
          className="shBasket"
          aria-label="سبد خرید"
          onClick={() => open("cart")}
        >
          <ShoppingCart />
          <span aria-live="polite">{fmt(bill.count)}</span>
        </button>
      </div>
      <div className="shCats">
        <button aria-pressed={!cat && !deals} onClick={clear}>
          همهٔ کالاها
        </button>
        {categories.map((c) => (
          <button
            key={c}
            aria-pressed={cat === c}
            onClick={() => {
              clear();
              category(c);
            }}
          >
            {c}
          </button>
        ))}
        <button
          className="shSpecial"
          aria-pressed={deals}
          onClick={() => {
            clear();
            offer(true);
            order("off");
          }}
        >
          پیشنهاد ویژه
        </button>
      </div>
      {home && (
        <>
          <Stories products={products} detail={detail} />
          <div className="shHero" data-slide={slide}>
            <div>
              <span>انتخاب روز · {promo.category}</span>
              <h1>
                {["وقتِ یک تغییر", "هم‌قدم با تو", "یک رایحهٔ تازه"][slide]}
              </h1>
              <p>
                {promo.title} با {fmt(promo.off)}٪ تخفیف
              </p>
              <button onClick={() => detail(promo)}>
                مشاهدهٔ محصول <ArrowLeft />
              </button>
            </div>
            <img alt={promo.title} src={image(promo.id)} />
            <div className="shSlides">
              <button
                aria-label="پیشنهاد قبلی"
                onClick={() => rotate((slide + 2) % 3)}
              >
                <ChevronRight />
              </button>
              {fmt(slide + 1)} از ۳
              <button
                aria-label="پیشنهاد بعدی"
                onClick={() => rotate((slide + 1) % 3)}
              >
                <ChevronLeft />
              </button>
            </div>
          </div>
          <Showroom
            products={products}
            recent={recent}
            detail={detail}
            filter={filter}
            compare={() => comparison()}
            help={() => open("help")}
            orders={() => open("orders")}
          />
          <div className="shBenefits">
            <span>
              <Truck />
              ارسال عادی رایگان از ۲ میلیون تومان
            </span>
            <span>
              <ShieldCheck />
              ضمانت اصالت کالا
            </span>
            <span>
              <RotateCcw />۷ روز فرصت بازگشت
            </span>
          </div>
        </>
      )}
      <div className="shLayout">
        <div className="shFilters">
          <div className="shBetween">
            <strong>فیلترها</strong>
            <button onClick={clear}>پاک کردن</button>
          </div>
          <label>
            <input
              type="checkbox"
              checked={onlyStock}
              onChange={() => available(!onlyStock)}
            />
            فقط کالاهای موجود
          </label>
          <label>
            <input
              type="checkbox"
              checked={deals}
              onChange={() => offer(!deals)}
            />
            فقط تخفیف‌دارها
          </label>
          <label className="shRange">
            سقف قیمت <strong>{money(max)}</strong>
            <input
              type="range"
              min="200000"
              max="4000000"
              step="100000"
              value={max}
              onChange={(e) => limit(+e.target.value)}
            />
          </label>
        </div>
        <div className="min-w-0">
          <div className="shBetween shSort">
            <h2>
              {onlyFav ? "علاقه‌مندی‌ها" : cat || "ویترین کالاها"} ·{" "}
              {fmt(results.length)} کالا
            </h2>
            <select
              aria-label="مرتب‌سازی"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option value="default">پیشنهاد ما</option>
              <option value="score">بالاترین امتیاز</option>
              <option value="off">بیشترین تخفیف</option>
              <option value="low">ارزان‌ترین</option>
              <option value="high">گران‌ترین</option>
            </select>
          </div>
          <div className="shGrid">
            {results.map((p) => (
              <div className="shProduct" key={p.id}>
                {favorite(p)}
                <button className="shInfo" onClick={() => detail(p)}>
                  <img alt="" loading="lazy" src={image(p.id)} />
                  {p.title}
                </button>
                <div className="shBetween">
                  <span className="shRating">
                    <Star fill="#ffbe2e" />
                    {fmt(p.rating)}
                  </span>
                  <small>
                    {p.stock <= 3 && p.stock
                      ? "فقط " + fmt(p.stock) + " عدد"
                      : p.stock
                        ? "موجود در انبار"
                        : "اتمام موجودی"}
                  </small>
                </div>
                <Price p={p} />
                <button
                  className="dkCompareBtn"
                  disabled={ids.length >= 3 && !ids.includes(p.id)}
                  onClick={() => comparison(p)}
                >
                  <Scale size={16} />
                  {ids.includes(p.id)
                    ? "دیدن مقایسه"
                    : ids.length >= 3
                      ? "مقایسه پر است"
                      : "مقایسه"}
                </button>
                {counter(p)}
              </div>
            ))}
          </div>
          {!results.length && (
            <div className="shEmpty">
              کالایی با این شرایط پیدا نشد.
              <button onClick={clear}>نمایش همهٔ کالاها</button>
            </div>
          )}
        </div>
      </div>
      {panel && (
        <NativeModal
          size={panel === "compare" || panel === "detail" ? "xl" : "lg"}
          title={
            {
              cart: "سبد خرید",
              checkout: "ارسال و ثبت آزمایشی",
              orders: "سفارش‌های من",
              success: "سفارش آزمایشی",
              detail: "بررسی محصول",
              compare: "مقایسه کالاها",
              help: "راهنمای خرید",
            }[panel]
          }
          close={() => open(null)}
        >
          <div className="shDialog">
            {panel === "compare" && (
              <Compare
                products={products}
                detail={detail}
                ids={ids}
                set={compare}
              />
            )}
            {panel === "help" && <Help />}
            {panel === "detail" && product && (
              <>
                <div className="shDetail">
                  <div>
                    <img
                      src={image(second ? alternate[product.id] : product.id)}
                      alt={product.title}
                    />
                    {alternate[product.id] && (
                      <button onClick={() => flip(!second)}>
                        {second ? "تصویر اصلی" : "نمای دوم محصول"}
                      </button>
                    )}
                  </div>
                  <div>
                    <div className="shBetween">
                      <span>{product.category}</span>
                      {favorite(product)}
                    </div>
                    <h2>{product.title}</h2>
                    <span className="shRating">
                      <Star fill="#ffbe2e" />
                      {fmt(product.rating)} از ۵
                    </span>
                    <p>{product.details}</p>
                    <p>فروشنده · روزین‌کالا</p>
                    <p>موجودی · {fmt(product.stock)} عدد</p>
                    <Price p={product} />
                    {counter(product)}
                    <button
                      className="dkCompareBtn"
                      onClick={() => comparison(product)}
                    >
                      <Scale size={16} />
                      {ids.length >= 3 ? "مدیریت مقایسه" : "مقایسه کالا"}
                    </button>
                    {cart[product.id] && (
                      <button className="shBuy" onClick={() => open("cart")}>
                        ادامهٔ خرید و دیدن سبد
                      </button>
                    )}
                  </div>
                </div>
                <Reviews
                  key={product.id}
                  review={state.reviews?.[product.id]}
                  save={(r) =>
                    update({ reviews: { ...state.reviews, [product.id]: r } })
                  }
                />
                <Rail
                  title="کالاهای مشابه"
                  products={products.filter(
                    (p) =>
                      p.category === product.category && p.id !== product.id,
                  )}
                  detail={detail}
                />
              </>
            )}
            {(panel === "cart" || panel === "checkout") &&
              (!bill.count ? (
                <div className="shEmpty">
                  <ShoppingCart />
                  سبد خرید شما خالی است.
                  <button onClick={() => open(null)}>بازگشت به فروشگاه</button>
                </div>
              ) : (
                <>
                  {bill.rows.map(({ p, qty }) => (
                    <div className="shLine" key={p.id}>
                      <img src={image(p.id)} alt="" />
                      <div className="flex-1">
                        {p.title}
                        <small>
                          {fmt(qty)} عدد · {money(qty * sale(p))}
                        </small>
                      </div>
                      {panel === "cart" && counter(p)}
                    </div>
                  ))}
                  {panel === "checkout" && (
                    <div className="shDelivery">
                      <label>
                        نشانی نمونه
                        <select
                          value={destination}
                          onChange={(e) => address(e.target.value)}
                        >
                          <option>خانه · تهران</option>
                          <option>محل کار · تهران</option>
                        </select>
                      </label>
                      <label>
                        <input
                          type="radio"
                          checked={!express}
                          onChange={() => fast(false)}
                        />
                        عادی · ۲ تا ۴ روز کاری
                      </label>
                      <label>
                        <input
                          type="radio"
                          checked={express}
                          onChange={() => fast(true)}
                        />
                        فوری · امروز
                      </label>
                    </div>
                  )}
                  {panel === "cart" && <Shipping total={bill.subtotal} />}
                  <div className="shBill">
                    {[
                      ["قیمت کالاها", money(bill.original)],
                      ["سود شما", money(bill.discount)],
                      [
                        "هزینهٔ ارسال",
                        bill.delivery ? money(bill.delivery) : "رایگان",
                      ],
                      ["جمع نهایی", money(bill.total)],
                    ].map(([label, value]) => (
                      <div className="shBetween" key={label}>
                        {label}
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>
                  {panel === "cart" ? (
                    <button className="shBuy" onClick={() => open("checkout")}>
                      ادامه و انتخاب ارسال
                    </button>
                  ) : (
                    <>
                      <button className="shBuy" onClick={submit}>
                        ثبت سفارش آزمایشی بدون پرداخت
                      </button>
                      <button onClick={() => open("cart")}>ویرایش سبد</button>
                    </>
                  )}
                </>
              ))}
            {panel === "success" && (
              <div className="shEmpty">
                <CheckCircle2 />
                سفارش آزمایشی ثبت شد. مبلغی پرداخت نشده است.
                <button onClick={() => open("orders")}>مشاهدهٔ سفارش‌ها</button>
              </div>
            )}
            {panel === "orders" &&
              (!orders.length ? (
                <p>هنوز سفارشی ثبت نکرده‌اید.</p>
              ) : (
                orders.map((o) => (
                  <details className="shBill" key={o.id}>
                    <summary>
                      {new Date(o.created).toLocaleDateString("fa-IR")} ·{" "}
                      {money(o.total)} · {o.id.slice(0, 8)}
                    </summary>
                    <p>
                      {o.destination} · ارسال {o.express ? "فوری" : "عادی"} ·
                      شبیه‌سازی
                    </p>
                    {Object.entries(o.quantities).map(([id, n]) => (
                      <p key={id}>
                        {catalog.find((p) => p.id === id)?.title} × {fmt(n)}
                      </p>
                    ))}
                  </details>
                ))
              ))}
          </div>
        </NativeModal>
      )}
    </div>
  );
}
