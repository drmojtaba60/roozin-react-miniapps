import { useEffect, useState } from "react";
import {
  Coins,
  RefreshCw,
  Calculator,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { source, parseRates, amount } from "../shared/marketModel";
import "./market.css";
const key = "roozin-market-v1";
function cached() {
  try {
    return parseRates(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return [];
  }
}
const clock = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const fa = (n: number) =>
  n.toLocaleString("fa-IR", { maximumFractionDigits: 2 });
export default function Market() {
  const [rates, set] = useState(cached),
    [status, mark] = useState<"loading" | "ok" | "failed">("loading");
  const [revision, reload] = useState(0),
    [rial, unit] = useState(false),
    [index, choose] = useState(0),
    [qty, type] = useState("۱"),
    [now, tick] = useState(Date.now),
    [warning, warn] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    let stopped = false;
    mark("loading");
    const timer = setTimeout(() => ctrl.abort(), 15000);
    async function update() {
      try {
        const res = await fetch(source, {
          signal: ctrl.signal,
          cache: "no-store",
          credentials: "omit",
        });
        if (!res.ok) throw Error();
        const json = await res.json();
        const fresh = parseRates(json);
        if (stopped) return;
        set(fresh);
        mark("ok");
        tick(Date.now());
        try {
          localStorage.setItem(key, JSON.stringify({ data: json.data }));
          warn(false);
        } catch {
          warn(true);
        }
      } catch {
        if (!stopped) mark("failed");
      } finally {
        clearTimeout(timer);
      }
    }
    void update();
    return () => {
      stopped = true;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [revision]);
  useEffect(() => {
    const interval = setInterval(() => reload((v) => v + 1), 30 * 60000);
    const minute = setInterval(() => tick(Date.now()), 60000);
    return () => {
      clearInterval(interval);
      clearInterval(minute);
    };
  }, []);
  const rate = rates[index],
    suffix = rial ? "ریال" : "تومان",
    price = (n: number) => fa(n * (rial ? 10 : 1));
  const quantity = amount(qty);
  return (
    <div className="mk" dir="rtl">
      <header>
        <div>
          <h1>
            <Coins />
            بازار طلا و ارز
          </h1>
          <p>نرخ بازار آزاد و طلا · زمان‌ها به وقت تهران</p>
        </div>
        <button
          disabled={status === "loading"}
          onClick={() => reload((n) => n + 1)}
        >
          <RefreshCw size={17} />{" "}
          {status === "loading" ? "دریافت نرخ‌ها…" : "به‌روزرسانی"}
        </button>
      </header>
      <div className="mkBar">
        <span role="status">
          {status === "failed"
            ? rate
              ? "اتصال برقرار نشد؛ نمایش آخرین نرخ‌های ذخیره‌شده"
              : "دریافت نرخ‌ها ناموفق بود. دوباره تلاش کنید."
            : status === "loading"
              ? rate
                ? "نمایش ذخیرهٔ قبلی تا دریافت نرخ‌ها"
                : "در حال اتصال به بازار…"
              : "آخرین دادهٔ دریافتی از منبع"}
        </span>
        <div>
          {["تومان", "ریال"].map((s) => (
            <button
              key={s}
              aria-pressed={suffix === s}
              onClick={() => unit(s === "ریال")}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      {warning && <p role="alert">ذخیرهٔ آفلاین در دسترس نیست.</p>}
      {rate && (
        <>
          <div className="mkGrid">
            {rates.map((r, i) => (
              <button
                className="mkCard"
                key={r.symbol}
                aria-pressed={index === i}
                onClick={() => choose(i)}
              >
                <div>
                  <b>{r.name}</b>
                  <small>{r.symbol.split("_")[0]}</small>
                </div>
                <strong>
                  {price(r.price)} <small>{suffix}</small>
                </strong>
                <div>
                  <span>هر {r.label}</span>
                  {r.change !== null && (
                    <b className={r.change < 0 ? "mkDown" : "mkUp"} dir="ltr">
                      {r.change > 0 ? (
                        <ArrowUpRight size={16} />
                      ) : r.change < 0 ? (
                        <ArrowDownRight size={16} />
                      ) : null}
                      {fa(r.change)}٪
                    </b>
                  )}
                </div>
                <small>
                  <Clock size={14} />
                  {clock.format(r.at)} {now - r.at > 3600000 && <em>قدیمی</em>}
                </small>
              </button>
            ))}
          </div>
          <div className="mkTools">
            <section>
              <h2>دامنهٔ قیمت · {rate.name}</h2>
              {rate.low &&
              rate.high &&
              rate.low <= rate.price &&
              rate.price <= rate.high ? (
                <>
                  <div className="mkTrack" dir="ltr">
                    <i
                      style={{
                        left:
                          (rate.high === rate.low
                            ? 50
                            : (100 * (rate.price - rate.low)) /
                              (rate.high - rate.low)) + "%",
                      }}
                    />
                  </div>
                  <div className="mkBar">
                    <span>
                      بیشترین
                      <br />
                      {price(rate.high)}
                    </span>
                    <span>
                      کمترین
                      <br />
                      {price(rate.low)}
                    </span>
                  </div>
                  <small>
                    مقادیر به {suffix} · نقطه نشان‌دهندهٔ آخرین نرخ است.
                  </small>
                </>
              ) : (
                <p>بازهٔ معتبر برای این نماد موجود نیست.</p>
              )}
            </section>
            <section>
              <h2>
                <Calculator size={19} />
                محاسبهٔ ارزش
              </h2>
              <label>
                مقدار به {rate.label}
                <input
                  inputMode="decimal"
                  dir="ltr"
                  value={qty}
                  maxLength={13}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              <output>
                {quantity === null
                  ? "مقدار معتبر وارد کنید"
                  : price(quantity * rate.price) + " " + suffix}
              </output>
              <small>
                برآورد بر اساس نرخ نمایش‌داده‌شده، بدون اجرت و کارمزد
              </small>
            </section>
          </div>
        </>
      )}
      <footer>
        منبع{" "}
        <a
          href="https://github.com/iran-market/iran-market.github.io"
          target="_blank"
          rel="noreferrer"
        >
          ایران مارکت ↗
        </a>{" "}
        · بررسی خودکار هر ۳۰ دقیقه · نرخ‌های با قدمت بیش از یک ساعت با برچسب
        قدیمی نمایش داده می‌شوند. قیمت‌ها ممکن است تأخیر داشته باشند.
      </footer>
    </div>
  );
}
