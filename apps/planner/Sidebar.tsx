import { useEffect, useRef, useState, type ElementType } from "react";
import { groups, hrefFor, routes, type Route } from "../../libs/shared/routes";
import { RoozinLogo } from "../../libs/shared/ui/brand";
import { ThemeSwitch } from "./ThemeSwitch";
import "./sidebar.css";
const small = matchMedia("(max-width: 860px)");
const key = "roozin.rail";
const clean = (s: string) =>
  s
    .replace(/[\s‌-]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .toLowerCase();
export function Sidebar({
  current,
  pages,
}: {
  current: Route;
  pages: Record<Route, [ElementType, unknown]>;
}) {
  const [mobile, size] = useState(small.matches);
  const [collapsed, set] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  const compact = !mobile && collapsed;
  const [query, search] = useState("");
  const drawer = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const resize = () => size(small.matches);
    small.addEventListener("change", resize);
    return () => small.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    drawer.current?.close();
    search("");
  }, [current]);
  const reveal = () =>
    list.current
      ?.querySelector("[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  useEffect(() => {
    if (!mobile) reveal();
  }, [mobile, current, compact]);
  function toggle() {
    search("");
    if (mobile) return drawer.current?.close();
    set(!collapsed);
    try {
      localStorage.setItem(key, collapsed ? "0" : "1");
    } catch {}
  }
  const links = Object.entries(groups)
    .map(
      ([title, names]) =>
        [
          title,
          names.filter((n) => clean(routes[n] + n).includes(clean(query))),
        ] as const,
    )
    .filter(([, names]) => names.length);
  const menu = (
    <div className={"rzSide" + (compact ? " rzSlim" : "")}>
      <div className="rzBrand">
        <a
          href={hrefFor("dashboard")}
          aria-label="روزین، صفحهٔ اصلی"
          onClick={() => drawer.current?.close()}
        >
          <RoozinLogo variant={compact ? "symbol" : "horizontal"} />
        </a>
        <button
          aria-label={
            mobile ? "بستن منو" : compact ? "گسترش منو" : "جمع کردن منو"
          }
          onClick={toggle}
        >
          {mobile ? "×" : compact ? "«" : "»"}
        </button>
      </div>
      {!compact && (
        <input
          className="rzSearch"
          type="search"
          aria-label="جست‌وجوی ابزارها"
          placeholder="جست‌وجوی ابزارها…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div
        role="navigation"
        aria-label="منوی اصلی"
        className="rzLinks"
        ref={list}
      >
        {links.map(([title, names]) => (
          <div key={title}>
            {!compact && <span>{title}</span>}
            {names.map((n) => {
              const Icon = pages[n][0];
              return (
                <a
                  key={n}
                  title={routes[n]}
                  aria-label={routes[n]}
                  aria-current={current === n ? "page" : undefined}
                  href={hrefFor(n)}
                  onClick={() => {
                    drawer.current?.close();
                    search("");
                  }}
                >
                  <Icon aria-hidden />
                  {!compact && routes[n]}
                </a>
              );
            })}
          </div>
        ))}
        {!links.length && <p role="status">ابزاری پیدا نشد.</p>}
      </div>
      <ThemeSwitch />
    </div>
  );
  return mobile ? (
    <>
      <div className="rzMobile">
        <button
          aria-label="باز کردن منو"
          onClick={() => {
            drawer.current?.showModal();
            reveal();
          }}
        >
          ☰
        </button>
        {routes[current]}
        <RoozinLogo size="sm" />
      </div>
      <dialog
        className="rzDrawer"
        aria-label="ابزارهای روزین"
        ref={drawer}
        onClose={() => search("")}
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current.close();
        }}
      >
        {menu}
      </dialog>
    </>
  ) : (
    menu
  );
}
