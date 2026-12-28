import { Community } from "../../ui/Community";
import { HomeSlides } from "../../ui/HomeSlides";
import { useState } from "react";
import {
  Store,
  ShoppingBag,
  Package,
  Headphones,
  Watch,
  Keyboard,
  Speaker,
  LampDesk,
  Camera,
  Plus,
  Minus,
} from "lucide-react";
import { Shell, Ticket, useRoute } from "../../shell";
import { useShop } from "../../data/store";
import { products, money, total } from "../../data/model";
const art = [Headphones, Watch, Keyboard, Speaker, LampDesk, Camera];
import {
  LifeBuoy,
  CloudUpload,
  Kanban,
  CalendarHeart,
  CalendarDays,
  UserRound,
} from "lucide-react";
const pages = [
  "browse",
  "cart",
  "orders",
  "profile",
  "appointments",
  "events",
  "support",
  "files",
  "team",
] as const;
export default function Catalog({
  account,
  appointments,
  support,
  files,
  team,
}: {
  account: React.ReactNode;
  support: React.ReactNode;
  files: React.ReactNode;
  team: React.ReactNode;
  appointments: (personal: boolean) => React.ReactNode;
}) {
  const {
    data: { orders, basket },
    run,
  } = useShop();
  const { path, go } = useRoute("customer", pages);
  const [q, query] = useState(""),
    [category, filter] = useState("");
  const rows = products
    .map((p, i) => ({ ...p, i }))
    .filter(
      (p) =>
        p.title.includes(q.trim()) && (!category || category === p.category),
    );
  const count = basket.reduce((n, l) => n + l.qty, 0);
  function controls(i: number) {
    const qty = basket.find((l) => l.product === i)?.qty ?? 0;
    const step = (delta: number) =>
      run({ type: "quantity", product: i, delta });
    return (
      <div className="flex items-center gap-2">
        <button
          className="primary"
          aria-label={"افزودن " + products[i].title}
          disabled={qty === 99}
          onClick={() => step(1)}
        >
          <Plus />
        </button>
        {!!qty && (
          <>
            <span>{qty.toLocaleString("fa")}</span>
            <button
              aria-label={"کاهش " + products[i].title}
              onClick={() => step(-1)}
            >
              <Minus />
            </button>
          </>
        )}
      </div>
    );
  }
  return (
    <Shell
      panel="customer"
      path={path}
      go={go}
      links={[
        [pages[0], "ویترین", Store],
        ["cart", "سبد خرید · " + count.toLocaleString("fa"), ShoppingBag],
        ["orders", "سفارش‌های من", Package],
        ["support", "تماس با ما و FAQ", LifeBuoy],
        ["files", "فایل‌ها", CloudUpload],
        ["team", "پروژه‌ها و تسک‌ها", Kanban],
        ["events", "رویدادهای شخصی", CalendarHeart],
        ["appointments", "قرارهای من", CalendarDays],
        ["profile", "پروفایل من", UserRound],
      ]}
    >
      {path === "support" ? (
        support
      ) : path === "files" ? (
        files
      ) : path === "team" ? (
        team
      ) : path === "appointments" || path === "events" ? (
        appointments(path === "events")
      ) : path === "profile" ? (
        account
      ) : (
        <>
          {path === "browse" ? (
            <>
              <HomeSlides
                panel="customer"
                fallback={
                  <div className="showcase">
                    <small>مجموعهٔ منتخب مدار</small>
                    <h1>برای میز کار شما</h1>
                    <p>صدا، تصویر و ابزارهای روزمره</p>
                    <button onClick={() => go("cart")}>
                      <ShoppingBag />
                      سبد خرید · {count.toLocaleString("fa")}
                    </button>
                    <Headphones />
                  </div>
                }
                action={
                  <button onClick={() => go("cart")}>
                    <ShoppingBag />
                    سبد خرید · {count.toLocaleString("fa")}
                  </button>
                }
              />
              <div className="flex flex-wrap gap-2 items-center my-6">
                <input
                  className="grow"
                  type="search"
                  aria-label="جست‌وجوی کالا"
                  placeholder="جست‌وجوی کالا…"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                {["", ...new Set(products.map((p) => p.category))].map((c) => (
                  <button
                    key={c}
                    aria-pressed={category === c}
                    className={category === c ? "primary" : ""}
                    onClick={() => filter(c)}
                  >
                    {c || "همه"}
                  </button>
                ))}
              </div>
              <div className="goods">
                {rows.map((p) => {
                  const Icon = art[p.i];
                  return (
                    <div key={p.i} className="card">
                      <div className="poster" style={{ background: p.tint }}>
                        <Icon />
                      </div>
                      <h2>{p.title}</h2>
                      <div className="flex justify-between gap-2 flex-wrap items-center">
                        <span>{money(p.price)}</span>
                        {controls(p.i)}
                      </div>
                    </div>
                  );
                })}
                {!rows.length && "کالایی پیدا نشد."}
              </div>
              <Community />
              <button className="primary" onClick={() => go("support")}>
                <LifeBuoy />
                تماس با ما و سؤالات متداول
              </button>
            </>
          ) : path === "cart" ? (
            <div className="grid gap-4">
              <h1>سبد خرید</h1>
              {basket.map((l) => (
                <div
                  key={l.product}
                  className="card flex flex-wrap items-center justify-between gap-3"
                >
                  <strong>{products[l.product].title}</strong>
                  {controls(l.product)}
                  {money(total([l]))}
                </div>
              ))}
              {count ? (
                <form
                  className="card grid gap-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const zone = String(
                      new FormData(e.currentTarget).get("zone"),
                    );
                    if (await run({ type: "checkout", zone })) go("orders");
                  }}
                >
                  <strong>مبلغ کل · {money(total(basket))}</strong>
                  <label>
                    منطقهٔ تحویل نمونه{" "}
                    <input
                      name="zone"
                      required
                      maxLength={70}
                      placeholder="مثلاً ونک"
                    />
                  </label>
                  <button className="primary">ثبت سفارش آزمایشی</button>
                </form>
              ) : (
                <button onClick={() => go("browse")}>
                  سبد خالی است · مشاهدهٔ ویترین
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              <h1>پیگیری سفارش‌ها</h1>
              {orders.map((o) => (
                <Ticket key={o.id} order={o}>
                  {o.stage === 0 && (
                    <button
                      onClick={() =>
                        run({
                          type: "transition",
                          id: o.id,
                          stage: 4,
                          panel: "customer",
                        })
                      }
                    >
                      لغو سفارش
                    </button>
                  )}
                </Ticket>
              ))}
            </div>
          )}
        </>
      )}
    </Shell>
  );
}
