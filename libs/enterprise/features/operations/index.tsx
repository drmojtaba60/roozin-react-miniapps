import { lazy, Suspense, useState } from "react";
const ProductsAdmin = lazy(() => import("../products/Manager"));
const SettingsAdmin = lazy(() => import("../settings"));
const CommunityManager = lazy(() => import("./CommunityManager"));
const SlideManager = lazy(() => import("./SlideManager"));
import {
  ChartColumn,
  Settings2,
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
  Bot,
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
  "chat",
  "settings",
  "support",
  "files",
  "team",
] as const;
export default function Operations({
  account,
  gallery,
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
  const colors = ["#dc9025", "#4362d8", "#8e62ce", "#0c977e", "#d45668"];
  let offset = 0;
  const segments = counts.map((n, i) => {
    const start = offset;
    offset += (n * 100) / Math.max(1, orders.length);
    return colors[i] + " " + start + "% " + offset + "%";
  });
  return (
    <Shell
      chat={chat}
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
        ["chat", "دستیار هوشمند", Bot],
        ["settings", "هوش مصنوعی و تنظیمات", Settings2],
        ["support", "تماس با ما و FAQ", LifeBuoy],
        ["files", "فایل‌ها", CloudUpload],
        ["team", "پروژه‌ها و تسک‌ها", Kanban],
        ["events", "رویدادهای شخصی", CalendarHeart],
        ["appointments", "قرارهای من", CalendarDays],
        ["users", "کاربران", UserRound],
      ]}
    >
      {path === "settings" ? (
        <Suspense fallback={<p>دریافت تنظیمات…</p>}>
          <SettingsAdmin />
        </Suspense>
      ) : path === "products" ? (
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
      ) : path === "chat" ? (
        chat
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
          <div className="flex items-center flex-wrap gap-3 mb-5">
            <h1 className="me-auto">
              {path === "overview"
                ? "عملیات فروش"
                : path === "reports"
                  ? "گزارش فروش"
                  : "مدیریت سفارش‌ها"}
            </h1>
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
            ].map(([label, value], i) => (
              <div key={label} className="card kpi">
                <span>
                  {
                    [
                      <ClipboardList key="all" />,
                      <PackageCheck key="pending" />,
                      <ChartColumn key="sales" />,
                    ][i]
                  }
                  {label}
                </span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {path === "orders" ? (
            <div className="orderFilters card flex flex-wrap gap-3 mb-4">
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
              {(q || stage !== -1) && (
                <button
                  onClick={() => {
                    query("");
                    set(-1);
                  }}
                >
                  پاک کردن فیلترها
                </button>
              )}
            </div>
          ) : (
            <div className="card mb-5 breakdown">
              <div
                className="orderRing"
                aria-hidden="true"
                style={{
                  background: orders.length
                    ? "conic-gradient(" + segments.join(",") + ")"
                    : "var(--soft)",
                }}
              >
                <div>
                  <strong>{orders.length.toLocaleString("fa")}</strong>سفارش
                </div>
              </div>
              <div>
                <h2>وضعیت سفارش‌ها</h2>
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
                          width:
                            (100 * counts[i]) / Math.max(1, ...counts) + "%",
                          background: colors[i],
                        }}
                      />
                    </span>
                    {counts[i].toLocaleString("fa")}
                  </button>
                ))}
              </div>
            </div>
          )}
          {path === "reports" ? (
            <div className="records">
              <table>
                <caption>فروش قطعی به تفکیک کالا</caption>
                <thead>
                  <tr>
                    <th scope="col">محصول</th>
                    <th scope="col">تعداد</th>
                    <th scope="col">مبلغ فروش</th>
                    <th scope="col">سهم از فروش</th>
                  </tr>
                </thead>
                <tbody>
                  {salesByProduct(orders).map(([id, p]) => {
                    const share = sales ? (100 * p.amount) / sales : 0;
                    return (
                      <tr key={id}>
                        <th scope="row">{p.title}</th>
                        <td data-label="تعداد">{p.qty.toLocaleString("fa")}</td>
                        <td data-label="فروش">{money(p.amount)}</td>
                        <td data-label="سهم فروش">
                          <span className="salesShare">
                            <meter
                              aria-label="سهم از فروش"
                              max={100}
                              value={share}
                            />
                            {share.toLocaleString("fa", {
                              maximumFractionDigits: 1,
                            })}
                            ٪
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" colSpan={2}>
                      جمع فروش
                    </th>
                    <td colSpan={2}>{money(sales)}</td>
                  </tr>
                </tfoot>
              </table>
              {!orders.some((o) => o.stage === 3) && (
                <p className="quietState">هنوز سفارشی تحویل نشده است.</p>
              )}
            </div>
          ) : (
            <div className="grid gap-3">
              <h2>
                {path === "overview" ? "نیازمند تصمیم" : "سفارش‌ها"}{" "}
                <small className="resultCount">
                  {rows.length.toLocaleString("fa")}
                </small>
              </h2>
              {!rows.length && (
                <p className="quietState">سفارشی در این بخش نیست.</p>
              )}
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
