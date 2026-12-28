import { lazy, Suspense, useState } from "react";
const ProductsAdmin = lazy(() => import("../products/Manager"));
const CommunityManager = lazy(() => import("./CommunityManager"));
const SlideManager = lazy(() => import("./SlideManager"));
import {
  ChartColumn,
  ClipboardList,
  PackageCheck,
  ArrowLeft,
} from "lucide-react";
import { Shell, Ticket, useRoute } from "../../shell";
import { useShop } from "../../data/store";
import { salesByProduct, states, total, money } from "../../data/model";
import {
  MessagesSquare,
  GalleryHorizontal,
  LifeBuoy,
  CloudUpload,
  Kanban,
  CalendarHeart,
  CalendarDays,
  UserRound,
  Images,
} from "lucide-react";
const pages = [
  "overview",
  "orders",
  "reports",
  "users",
  "gallery",
  "appointments",
  "events",
  "products",
  "community",
  "slides",
  "support",
  "files",
  "team",
] as const;
export default function Operations({
  account,
  gallery,
  appointments,
  support,
  files,
  team,
}: {
  account: React.ReactNode;
  support: React.ReactNode;
  files: React.ReactNode;
  team: React.ReactNode;
  gallery: React.ReactNode;
  appointments: (personal: boolean) => React.ReactNode;
}) {
  const {
    data: { orders },
    run,
  } = useShop();
  const { path, go } = useRoute("admin", pages);
  const [q, query] = useState(""),
    [stage, set] = useState(-1);
  const counts = states.map(
    (_, i) => orders.filter((o) => o.stage === i).length,
  );
  const rows = orders.filter((o) =>
    path === "overview"
      ? o.stage === 0
      : (stage < 0 || o.stage === stage) && (o.id + o.zone).includes(q.trim()),
  );
  const sales = orders
    .filter((o) => o.stage === 3)
    .reduce((sum, o) => sum + total(o.lines), 0);
  return (
    <Shell
      panel="admin"
      path={path}
      go={go}
      links={[
        [pages[0], "نمای کلی", ChartColumn],
        ["orders", "مدیریت سفارش‌ها", ClipboardList],
        ["reports", "گزارش فروش", PackageCheck],
        ["gallery", "گالری تصاویر", Images],
        ["products", "محصولات و دسته‌ها", PackageCheck],
        ["community", "نظرات و درباره ما", MessagesSquare],
        ["slides", "اسلایدشو", GalleryHorizontal],
        ["support", "تماس با ما و FAQ", LifeBuoy],
        ["files", "فایل‌ها", CloudUpload],
        ["team", "پروژه‌ها و تسک‌ها", Kanban],
        ["events", "رویدادهای شخصی", CalendarHeart],
        ["appointments", "قرارهای من", CalendarDays],
        ["users", "کاربران", UserRound],
      ]}
    >
      {path === "products" ? (
        <Suspense fallback={<p>دریافت محصولات…</p>}>
          <ProductsAdmin />
        </Suspense>
      ) : path === "community" ? (
        <Suspense fallback={<p>دریافت نظرات…</p>}>
          <CommunityManager />
        </Suspense>
      ) : path === "slides" ? (
        <Suspense fallback={<p>دریافت اسلایدها…</p>}>
          <SlideManager />
        </Suspense>
      ) : path === "support" ? (
        support
      ) : path === "files" ? (
        files
      ) : path === "team" ? (
        team
      ) : path === "appointments" || path === "events" ? (
        appointments(path === "events")
      ) : path === "gallery" ? (
        gallery
      ) : path === "users" ? (
        account
      ) : (
        <>
          {path === "overview" && (
            <button className="mb-4" onClick={() => go("slides")}>
              <GalleryHorizontal />
              مدیریت اسلایدشوی خانه
            </button>
          )}
          <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
            <h1>مرکز عملیات</h1>
            <button onClick={() => go("products")}>
              <PackageCheck /> مدیریت محصولات
            </button>
            <button
              className="primary"
              onClick={() => {
                set(0);
                query("");
                go("orders");
              }}
            >
              در انتظار بررسی · {counts[0].toLocaleString("fa")}
              <ArrowLeft />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 mb-5">
            {[
              ["کل سفارش‌ها", orders.length.toLocaleString("fa")],
              ["در حال پردازش", (counts[1] + counts[2]).toLocaleString("fa")],
              ["فروش تحویل‌شده", money(sales)],
            ].map(([label, value]) => (
              <div key={label} className="card kpi">
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {path === "orders" ? (
            <div className="flex flex-wrap gap-3 mb-4">
              <input
                className="grow"
                type="search"
                aria-label="جست‌وجو"
                placeholder="شماره سفارش یا منطقه…"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              <select
                aria-label="وضعیت"
                value={stage}
                onChange={(e) => set(+e.target.value)}
              >
                <option value="-1">همه وضعیت‌ها</option>
                {states.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="card mb-5">
              <h2>توزیع سفارش‌ها</h2>
              {states.map((s, i) => (
                <button
                  className="meter"
                  key={s}
                  onClick={() => {
                    set(i);
                    query("");
                    go("orders");
                  }}
                >
                  <span>{s}</span>
                  <span>
                    <span
                      style={{
                        width: (100 * counts[i]) / Math.max(1, ...counts) + "%",
                        background: [
                          "#f3ae42",
                          "#5268d7",
                          "#9c6dea",
                          "#11ab88",
                          "#e85869",
                        ][i],
                      }}
                    />
                  </span>
                  {counts[i].toLocaleString("fa")}
                </button>
              ))}
            </div>
          )}
          {path === "reports" ? (
            <div className="card">
              <h2>فروش قطعی به تفکیک کالا</h2>
              {salesByProduct(orders).map(([id, p]) => {
                const qty = p.qty;
                return (
                  <div
                    className="flex flex-wrap justify-between py-4 border-b border-slate-100"
                    key={id}
                  >
                    <strong>
                      {p.title} × {qty.toLocaleString("fa")}
                    </strong>
                    {money(p.amount)}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-3">
              <h2>{path === "overview" ? "نیازمند تصمیم" : "سفارش‌ها"}</h2>
              {!rows.length && <p>سفارشی در این بخش نیست.</p>}
              {rows.map((o) => (
                <Ticket key={o.id} order={o}>
                  {o.stage === 0 && (
                    <>
                      <button
                        className="primary"
                        onClick={() =>
                          run({
                            type: "transition",
                            id: o.id,
                            stage: 1,
                            panel: "admin",
                          })
                        }
                      >
                        تأیید و آماده‌سازی
                      </button>
                      <button
                        onClick={() =>
                          run({
                            type: "transition",
                            id: o.id,
                            stage: 4,
                            panel: "admin",
                          })
                        }
                      >
                        رد سفارش
                      </button>
                    </>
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
