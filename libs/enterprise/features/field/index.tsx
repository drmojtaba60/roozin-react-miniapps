import { lazy, Suspense, useEffect, useState } from "react";
const Products = lazy(() => import("../../ui/InventoryView"));
import {
  ShoppingBag,
  MapPin,
  Truck,
  History,
  Wifi,
  WifiOff,
  CheckCircle2,
} from "lucide-react";
import { useShop } from "../../data/store";
import { Community } from "../../ui/Community";
import { HomeSlides } from "../../ui/HomeSlides";
import { Shell, Ticket, useRoute } from "../../shell";
import {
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
  "dispatch",
  "products",
  "travel",
  "history",
  "gallery",
  "profile",
  "appointments",
  "events",
  "chat",
  "support",
  "files",
  "team",
] as const;
export default function Field({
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
  const { path, go } = useRoute("pwa", pages);
  const {
    data: { orders },
    run,
  } = useShop();
  const [online, set] = useState(navigator.onLine),
    [ready, offline] = useState(false);
  useEffect(() => {
    const check = () => set(navigator.onLine);
    addEventListener("online", check);
    addEventListener("offline", check);
    if ("serviceWorker" in navigator && import.meta.env.PROD)
      navigator.serviceWorker.ready.then(() => offline(true));
    return () => {
      removeEventListener("online", check);
      removeEventListener("offline", check);
    };
  }, []);
  const stage = pages.indexOf(path as (typeof pages)[number]) + 1;
  const labels = ["آمادهٔ دریافت", "در مسیر تحویل", "تحویل‌های انجام‌شده"];
  const rows = orders.filter((o) => o.stage === stage);
  const counts = [1, 2, 3].map(
    (step) => orders.filter((o) => o.stage === step).length,
  );
  const total = counts.reduce((sum, n) => sum + n, 0);
  const progress = total ? Math.round((100 * counts[2]) / total) : 0;
  const links = [
    ["dispatch", "مأموریت‌ها", MapPin],
    ["travel", "در مسیر", Truck],
    ["history", "تاریخچه", History],
    ["products", "محصولات", ShoppingBag],
    ["gallery", "گالری", Images],
    ["chat", "دستیار", Bot],
    ["support", "پشتیبانی", LifeBuoy],
    ["files", "فایل‌ها", CloudUpload],
    ["team", "تسک‌ها", Kanban],
    ["events", "رویدادها", CalendarHeart],
    ["appointments", "ملاقات‌ها", CalendarDays],
    ["profile", "پروفایل من", UserRound],
  ] as const;
  return (
    <Shell chat={chat} panel="pwa" path={path} go={go} links={links}>
      {path === "products" ? (
        <Suspense fallback={<p>دریافت محصولات…</p>}>
          <Products />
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
      ) : path === "profile" ? (
        account
      ) : (
        <>
          <div className="dispatch">
            <small className="flex items-center gap-2">
              {online ? <Wifi /> : <WifiOff />}
              {online ? "آنلاین" : "آفلاین"}
              {ready && " · آمادهٔ کار آفلاین"}
            </small>
            <h1>گزارش تحویل</h1>
            <strong>
              {counts[2].toLocaleString("fa")} از {total.toLocaleString("fa")}{" "}
              بسته
            </strong>
            <div
              className="deliveryRing"
              role="progressbar"
              aria-label="درصد تحویل"
              aria-valuenow={progress}
              style={{
                background: `conic-gradient(#adf76f ${progress}%, #ffffff26 0)`,
              }}
            >
              <span>{progress.toLocaleString("fa")}٪</span>
            </div>
          </div>
          <div className="quickStages">
            {links.slice(0, 3).map(([key, title, Icon], index) => (
              <button
                key={key}
                aria-pressed={path === key}
                onClick={() => go(key)}
              >
                <Icon />
                <strong>{counts[index].toLocaleString("fa")}</strong>
                <span>
                  {index === 0 ? "آماده" : index === 2 ? "تحویل شده" : title}
                </span>
              </button>
            ))}
          </div>
          <h2>
            {labels[stage - 1]} · {rows.length.toLocaleString("fa")}
          </h2>
          <div className="grid gap-4 md:grid-cols-2 my-5">
            {rows.map((o) => (
              <Ticket key={o.id} order={o}>
                {stage < 3 ? (
                  <button
                    className="primary w-full"
                    onClick={async () => {
                      if (
                        await run({
                          type: "transition",
                          id: o.id,
                          stage: stage + 1,
                          panel: "pwa",
                        })
                      )
                        go(stage === 1 ? "travel" : "history");
                    }}
                  >
                    {stage === 1 ? (
                      <>
                        <Truck />
                        شروع مسیر
                      </>
                    ) : (
                      <>
                        <CheckCircle2 />
                        ثبت تحویل
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-green-700">تحویل ثبت شد</span>
                )}
              </Ticket>
            ))}
            {!rows.length && (
              <div className="card emptyStage">
                <Truck />
                بسته‌ای در این بخش ندارید.
              </div>
            )}
          </div>
          {path === "dispatch" && (
            <>
              <HomeSlides panel="pwa" />
              <Community />
              <button className="primary" onClick={() => go("support")}>
                <LifeBuoy />
                تماس با ما و سؤالات متداول
              </button>
            </>
          )}
        </>
      )}
      <footer>
        {links
          .filter(([key]) =>
            ["dispatch", "travel", "products", "chat", "profile"].includes(key),
          )
          .map(([key, title, Icon]) => (
            <button
              key={key}
              aria-pressed={path === key}
              onClick={() => go(key)}
            >
              <Icon />
              {key === "dispatch"
                ? "مأموریت"
                : key === "profile"
                  ? "پروفایل"
                  : title}
            </button>
          ))}
      </footer>
    </Shell>
  );
}
