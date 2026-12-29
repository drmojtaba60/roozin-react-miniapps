import {
  useEffect,
  createContext,
  useRef,
  useState,
  type ReactNode,
  type ComponentType,
} from "react";
import {
  Menu,
  X,
  Orbit,
  ArrowUpLeft,
  Search,
  CalendarDays,
  ChevronLeft,
  MessageCircleMore,
  Sparkles,
  Minus,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useShop } from "../data/store";
import { money, lineProduct, states, total, type Order } from "../data/model";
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
export const DockedChat = createContext(false);
function ChatDock({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"idle" | "collapsed" | "open" | "large">(
    "idle",
  );
  const visible = mode === "open" || mode === "large";
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLElement>(null);
  function minimize() {
    setMode("collapsed");
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!visible) return;
    const node = box.current!;
    node.focus({ preventScroll: true });
    const viewport = window.visualViewport;
    function resize() {
      if (!viewport) return;
      node.style.setProperty("--view", viewport.height + "px");
      node.style.setProperty(
        "--lift",
        Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px",
      );
    }
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
    };
  }, [visible]);
  return (
    <div className="chatDock">
      <button
        ref={trigger}
        className="chatFab"
        aria-expanded={visible}
        aria-controls="chatDockWindow"
        aria-label={visible ? "جمع کردن گفتگو" : "شروع گفتگو با دستیار"}
        onClick={() => (visible ? minimize() : setMode("open"))}
      >
        {visible ? (
          <Minus />
        ) : (
          <>
            <MessageCircleMore />
            <Sparkles />
            <span>گفتگو با دستیار</span>
          </>
        )}
      </button>
      <section
        id="chatDockWindow"
        role="dialog"
        aria-label="گفتگوی سریع"
        tabIndex={-1}
        ref={box}
        hidden={!visible}
        data-large={mode === "large"}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            minimize();
          }
        }}
      >
        <div className="dockBar">
          <Sparkles />
          <strong>دستیار مدار</strong>
          <button
            aria-label={mode === "large" ? "اندازهٔ معمولی" : "بزرگ کردن گفتگو"}
            onClick={() => setMode(mode === "large" ? "open" : "large")}
          >
            {mode === "large" ? <Minimize2 /> : <Maximize2 />}
          </button>
          <button aria-label="کوچک کردن پنجره" onClick={minimize}>
            <Minus />
          </button>
        </div>
        <div className="dockContent">
          {mode !== "idle" && (
            <DockedChat.Provider value={true}>{children}</DockedChat.Provider>
          )}
        </div>
      </section>
    </div>
  );
}
export function Shell<T extends string>({
  chat,
  panel,
  path,
  go,
  links,
  children,
}: {
  panel: Panel;
  chat: ReactNode;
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
  const finder = useRef<HTMLDialogElement>(null);
  const [term, setTerm] = useState("");
  function openFinder() {
    setTerm("");
    finder.current?.showModal();
    finder.current?.querySelector("input")?.focus();
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.code === "KeyK" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        openFinder();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const normalize = (v: string) =>
    v.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s‌]/g, "").toLowerCase();
  const results = links.filter(([key, title]) =>
    normalize(title + " " + key).includes(normalize(term)),
  );
  const shortcut = links.find(
    ([key]) =>
      key === { admin: "users", customer: "cart", pwa: "profile" }[panel],
  );
  const ShortcutIcon = shortcut?.[2];
  const groups = [
    [
      panel === "admin"
        ? "عملیات فروش"
        : panel === "customer"
          ? "خرید"
          : "تحویل",
      [
        "overview",
        "browse",
        "dispatch",
        "travel",
        "history",
        "products",
        "cart",
        "orders",
        "reports",
      ],
    ],
    [
      "محتوا و ارتباطات",
      ["slides", "gallery", "community", "support", "chat", "settings"],
    ],
    [
      "فضای کار",
      ["team", "appointments", "events", "files", "profile", "users"],
    ],
  ] as const;
  const menu = (
    <div className="menu">
      <div className="brand">
        <Orbit />
        <strong>مدار</strong>
        <small>{panels[panel]}</small>
      </div>
      <nav>
        {groups.map(([label, keys]) => (
          <section key={label}>
            <h2>{label}</h2>
            {links
              .filter(([key]) => (keys as readonly string[]).includes(key))
              .map(([key, title, Icon]) => (
                <a
                  key={key}
                  href={
                    "/" + panel + "/" + (key !== links[0][0] ? key + "/" : "")
                  }
                  aria-current={path === key ? "page" : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
                      return;
                    e.preventDefault();
                    dialog.current?.close();
                    go(key);
                  }}
                >
                  <Icon />
                  {title}
                </a>
              ))}
          </section>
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
      <dialog className="finder" aria-label="جست‌وجوی صفحات" ref={finder}>
        <div>
          <Search />
          <input
            placeholder="نام صفحه را جست‌وجو کنید"
            aria-label="نام صفحه"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results.length) {
                finder.current?.close();
                go(results[0][0]);
              }
            }}
          />
          <button
            aria-label="بستن جست‌وجو"
            onClick={() => finder.current?.close()}
          >
            <X />
          </button>
        </div>
        <section>
          {results.map(([key, title, Icon]) => (
            <button
              key={key}
              onClick={() => {
                finder.current?.close();
                go(key);
              }}
            >
              <Icon />
              {title}
              <ChevronLeft />
            </button>
          ))}
          {!results.length && <p>صفحه‌ای با این نام پیدا نشد.</p>}
        </section>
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
          <span>
            {panels[panel]} <ChevronLeft />
          </span>
          <strong>{current?.[1]}</strong>
          <button
            className="findTrigger"
            aria-label="جست‌وجوی صفحات"
            onClick={openFinder}
          >
            <Search />
            <span>جست‌وجوی صفحات</span>
            <kbd dir="ltr">Ctrl K</kbd>
          </button>
          <small>
            <CalendarDays />
            {new Date().toLocaleDateString("fa-IR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </small>
          {shortcut && (
            <button
              className="topAction"
              aria-label={shortcut[1]}
              onClick={() => go(shortcut[0])}
            >
              {ShortcutIcon && <ShortcutIcon />}
              {panel === "customer" && <b>{shortcut[1].split(" · ")[1]}</b>}
            </button>
          )}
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
        {path !== "chat" && <ChatDock>{chat}</ChatDock>}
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
          .map((l) => lineProduct(l).title + " × " + l.qty.toLocaleString("fa"))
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
