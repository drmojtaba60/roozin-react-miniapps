import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentType,
} from "react";
import { Menu, X, Orbit, ArrowUpLeft } from "lucide-react";
import { useShop } from "../data/store";
import { money, products, states, total, type Order } from "../data/model";
const panels = { customer: "فروشگاه", admin: "مدیریت", pwa: "همراه تحویل" };
export type Panel = keyof typeof panels;
export function useRoute<T extends string>(panel: Panel, keys: readonly T[]) {
  const read = () => location.pathname.split("/")[2] || keys[0];
  const [path, set] = useState(read);
  useEffect(() => {
    const pop = () => set(read());
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, []);
  function go(key: T) {
    history.pushState(
      null,
      "",
      "/" + panel + "/" + (key === keys[0] ? "" : key + "/"),
    );
    set(key);
    window.scrollTo(0, 0);
  }
  return { path, go };
}
export function Shell<T extends string>({
  panel,
  path,
  go,
  links,
  children,
}: {
  panel: Panel;
  path: string;
  go: (key: T) => void;
  links: readonly (readonly [T, string, ComponentType])[];
  children: ReactNode;
}) {
  const { error, sync } = useShop();
  const dialog = useRef<HTMLDialogElement>(null);
  const current = links.find((l) => l[0] === path);
  useEffect(() => {
    document.title = (current?.[1] ?? "صفحه پیدا نشد") + " | مدار";
  }, [path]);
  const menu = (
    <div className="menu">
      <div className="brand">
        <Orbit />
        <strong>مدار</strong>
        <small>{panels[panel]}</small>
      </div>
      <nav>
        {links.map(([key, title, Icon], i) => (
          <a
            key={key}
            href={"/" + panel + "/" + (i ? key + "/" : "")}
            aria-current={path === key ? "page" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              dialog.current?.close();
              go(key);
            }}
          >
            <Icon />
            {title}
          </a>
        ))}
      </nav>
      <div className="switch">
        <small>پنل‌های دیگر</small>
        {(Object.keys(panels) as Panel[])
          .filter((k) => k !== panel)
          .map((k) => (
            <a href={"/" + k + "/"} key={k}>
              {panels[k]}
              <ArrowUpLeft />
            </a>
          ))}
        <p>نسخهٔ نمایشی · داده‌های محلی</p>
      </div>
    </div>
  );
  return (
    <div className={"shell " + panel}>
      <aside>{menu}</aside>
      <dialog aria-label="منوی پنل" ref={dialog}>
        <button aria-label="بستن" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        {menu}
      </dialog>
      <main>
        <header>
          <button
            aria-label="منو"
            className="hamburger"
            onClick={() => dialog.current?.showModal()}
          >
            <Menu />
          </button>
          <span>مدار / {panels[panel]}</span>
          <strong>{current?.[1]}</strong>
          <small>
            {new Date().toLocaleDateString("fa-IR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </small>
        </header>
        {error && (
          <div role="alert">
            {error}
            <button onClick={sync}>خواندن دوباره</button>
          </div>
        )}
        {current ? (
          children
        ) : (
          <div className="card">
            این مسیر پیدا نشد.{" "}
            <button onClick={() => go(links[0][0])}>بازگشت</button>
          </div>
        )}
      </main>
    </div>
  );
}
export function Ticket({
  order: o,
  children,
}: {
  order: Order;
  children?: ReactNode;
}) {
  return (
    <div className="card ticket">
      <div className="flex items-center justify-between gap-2">
        <strong>سفارش {o.id}</strong>
        <span className={"badge s" + o.stage}>{states[o.stage]}</span>
      </div>
      <p>
        {o.lines
          .map(
            (l) =>
              products[l.product].title + " × " + l.qty.toLocaleString("fa"),
          )
          .join("، ")}
      </p>
      <div className="flex flex-wrap justify-between gap-2">
        <span>
          {o.zone} · {new Date(o.at).toLocaleDateString("fa-IR")}
        </span>
        <strong>{money(total(o.lines))}</strong>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
