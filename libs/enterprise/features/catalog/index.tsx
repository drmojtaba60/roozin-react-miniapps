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
  Plus,
  Minus,
} from "lucide-react";
import { Shell, Ticket, useRoute } from "../../shell";
import { useShop } from "../../data/store";
import { checkBasket, lineProduct, money, total } from "../../data/model";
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
              <InventoryView catalog={catalog} controls={controls} />
              <Community />
              <button className="primary" onClick={() => go("support")}>
                <LifeBuoy />
                تماس با ما و سؤالات متداول
              </button>
            </>
          ) : path === "cart" ? (
            <div className="grid gap-4">
              <h1>سبد خرید</h1>
              {(warning || catalog.error) && (
                <p role="alert">{warning || catalog.error}</p>
              )}
              {basket.map((l) => (
                <div
                  key={l.product}
                  className="card flex flex-wrap items-center justify-between gap-3"
                >
                  <strong>{lineProduct(l).title}</strong>
                  {catalog.data && !checkBasket([l], catalog.data.products) && (
                    <small role="alert">
                      قیمت یا موجودی تغییر کرده است. تعداد را اصلاح یا کالا را
                      حذف و دوباره اضافه کنید.
                    </small>
                  )}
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
