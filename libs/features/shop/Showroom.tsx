import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  ArrowLeft,
  Scale,
  Star,
  History,
  BadgePercent,
  Wallet,
  MessagesSquare,
  PackageCheck,
  Headphones,
  Truck,
} from "lucide-react";
import { image } from "./store";
import { sale, type Product, freeShipping, addComparison } from "./model";
import "./showroom.css";
const fa = (n: number) => n.toLocaleString("fa-IR");
const price = (p: Product) => fa(sale(p)) + " تومان";
type Browse = { products: Product[]; detail: (p: Product) => void };
export function Stories({ products, detail }: Browse) {
  const labels = [
    "قدم‌های سبک",
    "وقت‌شناسی",
    "روزهای سرد",
    "رایحهٔ بهار",
    "هدیهٔ خاص",
    "استایل رسمی",
    "نخ و پنبه",
    "انتخاب لوکس",
    "مراقبت مو",
    "ورزش روزانه",
    "چرم و فلز",
  ];
  return (
    <div className="dkStories">
      {products.slice(0, labels.length).map((p, i) => (
        <button key={p.id} onClick={() => detail(p)}>
          <span>
            <img src={image(p.id)} alt="" />
          </span>
          {labels[i]}
        </button>
      ))}
    </div>
  );
}
export function Rail({
  products,
  detail,
  title,
  special = false,
  all,
}: Browse & { title: string; special?: boolean; all?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!products.length) return null;
  function scroll(dir: number) {
    const el = ref.current!;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  }
  return (
    <section
      className={"dkRail " + (special ? "dkSale" : "")}
      aria-label={title}
    >
      <header>
        {special ? <Flame /> : <History />}
        <h2>{title}</h2>
        {all && (
          <button onClick={all}>
            مشاهده همه <ArrowLeft size={16} />
          </button>
        )}
        <div className="flex gap-2">
          <button aria-label={"قبلی " + title} onClick={() => scroll(1)}>
            <ChevronRight />
          </button>
          <button aria-label={"بعدی " + title} onClick={() => scroll(-1)}>
            <ChevronLeft />
          </button>
        </div>
      </header>
      <div ref={ref} className="dkStrip">
        {products.map((p) => (
          <button key={p.id} onClick={() => detail(p)}>
            <img loading="lazy" src={image(p.id)} alt="" />
            <span>{p.title}</span>
            <div>
              {!!p.off && <b>{fa(p.off)}٪</b>}
              <strong>{p.stock ? price(p) : "ناموجود"}</strong>
            </div>
            {p.off > 0 && <del>{fa(p.price)}</del>}
          </button>
        ))}
      </div>
    </section>
  );
}
export function Showroom({
  products,
  detail,
  recent,
  filter,
  compare,
  help,
  orders,
}: Browse & {
  recent: string[];
  filter: (key: string) => void;
  compare: () => void;
  help: () => void;
  orders: () => void;
}) {
  const stock = products.filter((p) => p.stock);
  const deals = stock.filter((p) => p.off).sort((a, b) => b.off - a.off);
  const top = stock.sort((a, b) => b.rating - a.rating).slice(0, 6);
  const actions = [
    [BadgePercent, "شگفت‌انگیز", () => filter("off"), "#eb2448"],
    [Wallet, "زیر یک میلیون", () => filter("budget"), "#079678"],
    [Star, "بالاترین امتیاز", () => filter("score"), "#e68b0c"],
    [Scale, "مقایسه کالا", compare, "#7753da"],
    [PackageCheck, "پیگیری سفارش", orders, "#197bc9"],
    [Headphones, "راهنمای خرید", help, "#cc429b"],
  ] as const;
  return (
    <>
      <div className="dkLinks">
        {actions.map(([Icon, name, click, color]) => (
          <button key={name} onClick={click}>
            <span style={{ color, background: color + "14" }}>
              <Icon />
            </span>
            {name}
          </button>
        ))}
      </div>
      <Rail
        products={deals}
        detail={detail}
        title="پیشنهادهای شگفت‌انگیز"
        special
        all={() => filter("off")}
      />
      <div className="dkCampaign">
        {[
          ["کفش", "همراه هر قدم", "sports-2"],
          ["زیبایی", "مراقبت روزانه", "perfume"],
          ["پوشاک", "استایل فصل", "jacket-3"],
        ].map(([cat, title, id]) => (
          <button key={cat} onClick={() => filter(cat)}>
            <div>
              <small>{cat}</small>
              <strong>{title}</strong>
              <span>
                خرید <ArrowLeft size={16} />
              </span>
            </div>
            <img src={image(id)} alt="" />
          </button>
        ))}
      </div>
      <Rail
        products={recent.flatMap((id) => products.filter((p) => p.id === id))}
        title="بازدیدهای اخیر شما"
        detail={detail}
      />
      {top.length > 0 && (
        <section className="dkRail">
          <header>
            <Star color="#ef9800" />
            <h2>محبوب‌ترین‌ها بر اساس امتیاز</h2>
            <button onClick={() => filter("score")}>
              مشاهده همه <ArrowLeft size={16} />
            </button>
          </header>
          <div className="dkRank">
            {top.map((p, i) => (
              <button key={p.id} onClick={() => detail(p)}>
                <img loading="lazy" src={image(p.id)} alt="" />
                <b>{fa(i + 1)}</b>
                <div>
                  {p.title}
                  <small>
                    ⭐ {fa(p.rating)} · {price(p)}
                  </small>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
export function Compare({
  products,
  detail,
  ids,
  set,
}: Browse & { ids: string[]; set: (ids: string[]) => void }) {
  return (
    <div className="dkCompare">
      <p>تا سه کالا را برای بررسی کنار هم انتخاب کنید.</p>
      {ids.length < 3 && (
        <select
          aria-label="انتخاب کالا برای مقایسه"
          value=""
          onChange={(e) => set(addComparison(ids, e.target.value))}
        >
          <option disabled value="">
            افزودن کالا به مقایسه…
          </option>
          {products
            .filter((p) => !ids.includes(p.id))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
        </select>
      )}
      <div className="flex overflow-x-auto gap-3">
        {ids.map((id) => {
          const p = products.find((item) => item.id === id)!;
          return (
            <article key={id}>
              <button onClick={() => detail(p)}>
                <img src={image(id)} alt="" />
                {p.title}
              </button>
              <strong>{p.stock ? price(p) : "ناموجود"}</strong>
              <span>تخفیف {fa(p.off)}٪</span>
              <span>⭐ {fa(p.rating)} از ۵</span>
              <span>موجودی {fa(p.stock)} عدد</span>
              <p>{p.details}</p>
              <button onClick={() => set(ids.filter((k) => k !== id))}>
                حذف از مقایسه
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
export type Review = { score: number; text: string };
export function Reviews({
  review,
  save,
}: {
  review?: Review;
  save: (r: Review) => void;
}) {
  const [score, rate] = useState(review?.score ?? 5);
  const [text, edit] = useState(review?.text ?? "");
  return (
    <details className="dkReview">
      <summary>
        <MessagesSquare size={18} /> نظر و امتیاز شما
      </summary>
      {review && (
        <p role="status">
          نظر ثبت‌شده · {fa(review.score)} ستاره — {review.text}
        </p>
      )}
      <div className="flex gap-2 my-3">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            aria-label={fa(n) + " ستاره"}
            aria-pressed={score === n}
            onClick={() => rate(n)}
          >
            <Star color="#eba100" fill={n <= score ? "#ffbf27" : "none"} />
          </button>
        ))}
      </div>
      <textarea
        aria-label="متن نظر"
        placeholder="تجربهٔ خود را بنویسید…"
        maxLength={500}
        value={text}
        onChange={(e) => edit(e.target.value)}
      />
      <button
        className="shBuy"
        disabled={
          !text.trim() ||
          (review?.score === score && review.text === text.trim())
        }
        onClick={() => save({ score, text: text.trim() })}
      >
        {review ? "ویرایش نظر" : "ثبت نظر در این مرورگر"}
      </button>
    </details>
  );
}
export function Shipping({ total }: { total: number }) {
  const left = Math.max(0, freeShipping - total);
  return (
    <div className="dkShipping">
      <Truck />
      {left
        ? fa(left) + " تومان تا ارسال عادی رایگان"
        : "ارسال عادی این سبد رایگان است"}
      <progress
        aria-label="ارسال رایگان"
        max={freeShipping}
        value={Math.min(total, freeShipping)}
      />
    </div>
  );
}
export function Help() {
  return (
    <div className="dkHelp">
      {[
        [
          "هزینه ارسال چقدر است؟",
          "ارسال عادی ۵۹ هزار تومان و از دو میلیون تومان رایگان است. ارسال فوری ۱۱۵ هزار تومان است.",
        ],
        [
          "چطور کالاها را مقایسه کنم؟",
          "روی مقایسه در کارت کالا بزنید و دو کالای دیگر را از فهرست انتخاب کنید.",
        ],
        [
          "کجا سفارش‌هایم را ببینم؟",
          "از بالای صفحه سفارش‌ها را باز کنید. سفارش‌ها فقط در همین مرورگر ذخیره می‌شوند.",
        ],
        [
          "آیا پرداخت واقعی است؟",
          "خیر، همه کالاها و سفارش‌ها نمایشی هستند. هیچ پولی دریافت و هیچ سفارشی ارسال نمی‌شود.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
