import { Community } from "../../ui/Community";
import { HomeSlides } from "../../ui/HomeSlides";
import { InventoryView, useInventory } from "../../ui/InventoryView";
import { fetchCatalog } from "../../data/inventory";
import { apiError } from "../../data/http";
import { useState } from "react";
import {
  Store,
  ShoppingBag,
  Package,
  Headphones,
  ArrowDown,
  Plus,
  Minus,
} from "lucide-react";
import { Shell, Ticket, useRoute } from "../../shell";
import { useShop } from "../../data/store";
import { checkBasket, lineProduct, money, total } from "../../data/model";
import {
  Bot,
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
  "chat",
  "support",
  "files",
  "team",
] as const;
export default function Catalog({
  account,
  appointments,
  chat,
  support,
  files,
  team,
}: {
  account: React.ReactNode;
  chat: React.ReactNode;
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
  const catalog = useInventory(false, path === "browse" || path === "cart");
  const [warning, warn] = useState("");
  const count = basket.reduce((n, l) => n + l.qty, 0);
  function controls(i: number) {
    const offer = catalog.data?.products.find((x) => x.id === i);
    const title = offer?.title ?? "کالا";
    const qty = basket.find((l) => l.product === i)?.qty ?? 0;
    const step = (delta: number) =>
      run({ type: "quantity", product: i, delta, offer });
    return (
      <div className="flex items-center gap-2">
        <button
          className="primary"
          aria-label={"افزودن " + title}
          disabled={!offer || qty >= Math.min(99, offer.stock)}
          onClick={() => step(1)}
        >
          <Plus />
        </button>
        {!!qty && (
          <>
            <span>{qty.toLocaleString("fa")}</span>
            <button aria-label={"کاهش " + title} onClick={() => step(-1)}>
              <Minus />
            </button>
          </>
        )}
      </div>
    );
  }
  const browseAction = (
    <button
      onClick={() => {
        const products = document.getElementById("store-products");
        products?.focus({ preventScroll: true });
        products?.scrollIntoView({ block: "start" });
      }}
    >
      <ArrowDown />
      مشاهدهٔ محصولات
    </button>
  );
  return (
    <Shell
      chat={chat}
      panel="customer"
      path={path}
      go={go}
      links={[
        [pages[0], "ویترین", Store],
        ["cart", "سبد خرید · " + count.toLocaleString("fa"), ShoppingBag],
        ["orders", "سفارش‌های من", Package],
        ["chat", "دستیار هوشمند", Bot],
        ["support", "تماس با ما و FAQ", LifeBuoy],
        ["files", "فایل‌ها", CloudUpload],
        ["team", "پروژه‌ها و تسک‌ها", Kanban],
        ["events", "رویدادهای شخصی", CalendarHeart],
        ["appointments", "قرارهای من", CalendarDays],
        ["profile", "پروفایل من", UserRound],
      ]}
    >
      {path === "chat" ? (
        chat
      ) : path === "support" ? (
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
                    {browseAction}
                    <Headphones />
                  </div>
                }
                action={browseAction}
              />
              <section
                id="store-products"
                aria-label="محصولات فروشگاه"
                tabIndex={-1}
              >
                <InventoryView catalog={catalog} controls={controls} />
              </section>
              <Community />
              <button className="primary" onClick={() => go("support")}>
                <LifeBuoy />
                تماس با ما و سؤالات متداول
              </button>
            </>
          ) : path === "cart" ? (
            <div className="grid gap-4">
              <h1>
                سبد خرید{" "}
                <small className="resultCount">
                  {count.toLocaleString("fa")} کالا
                </small>
              </h1>
              <div className="basketLayout">
                <div className="grid gap-3">
                  {(warning || catalog.error) && (
                    <p role="alert">{warning || catalog.error}</p>
                  )}
                  {basket.map((l) => (
                    <div
                      key={l.product}
                      className="card flex flex-wrap items-center justify-between gap-3"
                    >
                      <strong>{lineProduct(l).title}</strong>
                      {catalog.data &&
                        !checkBasket([l], catalog.data.products) && (
                          <small role="alert">
                            قیمت یا موجودی تغییر کرده است. تعداد را اصلاح یا
                            کالا را حذف و دوباره اضافه کنید.
                          </small>
                        )}
                      {controls(l.product)}
                      {money(total([l]))}
                    </div>
                  ))}
                </div>
                {count ? (
                  <form
                    className="card checkout grid gap-4"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const zone = String(
                        new FormData(e.currentTarget).get("zone"),
                      );
                      try {
                        const fresh = await fetchCatalog();
                        catalog.reload();
                        warn("");
                        if (
                          await run({
                            type: "checkout",
                            zone,
                            offers: fresh.products,
                          })
                        )
                          go("orders");
                      } catch (err) {
                        warn(apiError(err).message);
                      }
                    }}
                  >
                    <h2>خلاصهٔ سفارش</h2>
                    <p>
                      تعداد کالا <b>{count.toLocaleString("fa")}</b>
                    </p>
                    <p>
                      مبلغ کل <b>{money(total(basket))}</b>
                    </p>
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
                  <section className="quietState">
                    <ShoppingBag />
                    <h2>سبد خریدتان خالی است</h2>
                    <p>با انتخاب محصول از ویترین، خریدتان را شروع کنید.</p>
                    <button className="primary" onClick={() => go("browse")}>
                      مشاهدهٔ محصولات
                    </button>
                  </section>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              <h1>پیگیری سفارش‌ها</h1>
              {!orders.length && (
                <section className="quietState">
                  <Package />
                  <h2>هنوز سفارشی ندارید</h2>
                  <p>بعد از ثبت سفارش، وضعیت تحویل را اینجا دنبال کنید.</p>
                  <button className="primary" onClick={() => go("browse")}>
                    مشاهدهٔ محصولات
                  </button>
                </section>
              )}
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
