import { useEffect, useState } from "react";
import {
  MapPin,
  Truck,
  History,
  Wifi,
  WifiOff,
  CheckCircle2,
} from "lucide-react";
import { useShop } from "../../data/store";
import { Shell, Ticket, useRoute } from "../../shell";
import { UserRound } from "lucide-react";
const pages = ["dispatch", "travel", "history", "profile"] as const;
export default function Field({ account }: { account: React.ReactNode }) {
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
  const links = [
    ["dispatch", "مأموریت‌ها", MapPin],
    ["travel", "در مسیر", Truck],
    ["history", "تاریخچه", History],
    ["profile", "پروفایل من", UserRound],
  ] as const;
  return (
    <Shell panel="pwa" path={path} go={go} links={links}>
      {path === "profile" ? (
        account
      ) : (
        <>
          <div className="dispatch">
            <small className="flex items-center gap-2">
              {online ? <Wifi /> : <WifiOff />}
              {online ? "آنلاین" : "آفلاین"} ·{" "}
              {ready ? "نسخهٔ آفلاین آماده است" : "ذخیره روی دستگاه"}
            </small>
            <h1>{labels[stage - 1]}</h1>
            <strong>{rows.length.toLocaleString("fa")} بسته</strong>
            <Truck />
          </div>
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
            {!rows.length && <p>بسته‌ای در این بخش ندارید.</p>}
          </div>
        </>
      )}
      <footer>
        {links.map(([key, title, Icon]) => (
          <button key={key} aria-pressed={path === key} onClick={() => go(key)}>
            <Icon />
            {title}
          </button>
        ))}
      </footer>
    </Shell>
  );
}
