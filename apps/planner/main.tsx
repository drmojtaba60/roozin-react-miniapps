import { NativeModalServiceHost } from "../../libs/shared/ui/NativeModalServiceHost";
import { ModalServiceHost } from "../../libs/shared/ui/ModalServiceHost";
import { Direction } from "radix-ui";
import "../../libs/shared/ui/styles";
import { ErrorBoundary } from "../../libs/shared/ui/advanced";
import {
  lazy,
  Suspense,
  useEffect,
  useSyncExternalStore,
  type ComponentType,
} from "react";
import { Spinner, Alert } from "../../libs/shared/ui/display";
import { createRoot } from "react-dom/client";
import { RoozinLogo } from "../../libs/shared/ui/brand";
import { canEdit, type StorageStatus } from "../../libs/shared/storage";
import { useTasks } from "../../libs/features/tasks/stores";
import { useMeetings } from "../../libs/features/calendar/stores";
import { useItems as useHabits } from "../../libs/features/habits/stores";
import { useItems as useNotes } from "../../libs/features/notes/stores";
import { useItems as useExpenses } from "../../libs/features/expenses/stores";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import {
  CalendarDays,
  ListChecks,
  HardDrive,
  NotebookPen,
  Repeat2,
  Wallet,
  LayoutDashboard,
  PanelsTopLeft,
  Blocks,
  ShoppingBag,
  Stethoscope,
  Bot,
  MessageCircleQuestion,
  Workflow,
  Coins,
  Timer,
  Dumbbell,
  Camera,
  MessagesSquare,
  Columns3,
  Users,
} from "lucide-react";
import "./mini.css";
import { ThemeSwitch } from "./ThemeSwitch";
import "./theme.css";
import {
  routes,
  routeNames,
  hrefFor,
  resolveRoute,
  type Route,
} from "../../libs/shared/routes";

// داشبورد برای نمایش آمار به مخزن‌ها نیاز دارد. نمای هر بخش فقط با باز شدن همان مسیر دریافت می‌شود.
const Dashboard = lazy(() =>
  import("../../libs/features/dashboard").then((m) => ({ default: m.Dashboard })),
);
const Builder = lazy(() => import("../../libs/features/builder"));
const CRM = lazy(() => import("../../libs/features/crm"));
const Gantt = lazy(() => import("../../libs/features/Gantt"));
const Forms = lazy(() => import("../../libs/features/FormBuilder"));
const Calendar = lazy(() =>
  import("../../libs/features/calendar/ui/views/Calendar").then((m) => ({
    default: m.Calendar,
  })),
);
const Tasks = lazy(() =>
  import("../../libs/features/tasks/ui/views/Tasks").then((m) => ({
    default: m.Tasks,
  })),
);
const Notes = lazy(() =>
  import("../../libs/features/notes/ui/views/Notes").then((m) => ({
    default: m.Notes,
  })),
);
const Habits = lazy(() =>
  import("../../libs/features/habits/ui/views/Habits").then((m) => ({
    default: m.Habits,
  })),
);
const Expenses = lazy(() =>
  import("../../libs/features/expenses/ui/views/Expenses").then((m) => ({
    default: m.Expenses,
  })),
);
const Karbon = lazy(() => import("../../libs/features/karbon"));
const TeamPage = lazy(() => import("./TeamPage"));
const Shop = lazy(() => import("../../libs/features/shop"));
const Doctor = lazy(() => import("../../libs/features/doctor"));
const Chat = lazy(() => import("../../libs/features/chat"));
const Forum = lazy(() => import("../../libs/features/forum"));
const Flows = lazy(() => import("../../libs/features/Flows"));
const Market = lazy(() => import("../../libs/features/Market"));
const Pomodoro = lazy(() => import("../../libs/features/pomodoro"));
const Fitness = lazy(() => import("../../libs/features/fitness"));
const Views = lazy(() => import("../../libs/features/views"));
const Comments = lazy(() => import("../../libs/features/comments"));
const Gallery = lazy(() => import("../../libs/shared/gallery"));
const pages = {
  dashboard: [LayoutDashboard, Dashboard],
  builder: [PanelsTopLeft, Builder],
  crm: [Users, CRM],
  gantt: [Columns3, Gantt],
  forms: [ListChecks, Forms],
  calendar: [CalendarDays, Calendar],
  tasks: [ListChecks, Tasks],
  notes: [NotebookPen, Notes],
  habits: [Repeat2, Habits],
  expenses: [Wallet, Expenses],
  karbon: [Columns3, Karbon],
  team: [Users, TeamPage],
  shop: [ShoppingBag, Shop],
  doctor: [Stethoscope, Doctor],
  chat: [Bot, Chat],
  forum: [MessageCircleQuestion, Forum],
  flows: [Workflow, Flows],
  market: [Coins, Market],
  pomodoro: [Timer, Pomodoro],
  fitness: [Dumbbell, Fitness],
  views: [Camera, Views],
  comments: [MessagesSquare, Comments],
  ui: [Blocks, Gallery],
} satisfies Record<Route, [typeof Blocks, ComponentType]>;

const messages = {
  readError:
    "خواندن اطلاعات ممکن نشد. دسترسی مرورگر به فضای ذخیره‌سازی را بررسی کنید.",
  invalid: "ساختار اطلاعات معتبر نیست. داده‌های قبلی دست‌نخورده باقی ماندند.",
  future: "برای خواندن این اطلاعات به نسخهٔ جدیدتر برنامه نیاز دارید.",
  migrationError: "ارتقای اطلاعات انجام نشد. فضای آزاد دستگاه را بررسی کنید.",
  unsaved:
    "تغییرات فقط در حافظه‌اند. پیش از بستن صفحه، فضای آزاد و تغییرات تب‌های دیگر را بررسی کنید.",
};
const selectStorage = (s: { storage: StorageStatus }) => s.storage;
function subscribe(fn: () => void) {
  window.addEventListener("popstate", fn);
  function navigate(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute("download") ||
        link.origin !== location.origin || link.hash ||
        !routeNames.some(name => hrefFor(name) === link.pathname)) return;
    event.preventDefault();
    if (link.href === location.href) return;
    history.pushState(null, "", link.href);
    fn();
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", navigate);
  return () => {
    window.removeEventListener("popstate", fn);
    document.removeEventListener("click", navigate);
  };
}

function App() {
  const current = useSyncExternalStore(subscribe, () =>
    resolveRoute(location.pathname),
  );
  const [, View] = pages[current];
  useEffect(() => {
    document.title = routes[current] + " | روزین";
  }, [current]);
  const stores = [
    ["tasks", "کارها", useTasks(selectStorage)],
    ["calendar", "ملاقات‌ها", useMeetings(selectStorage)],
    ["notes", "یادداشت‌ها", useNotes(selectStorage)],
    ["habits", "عادت‌ها", useHabits(selectStorage)],
    ["expenses", "هزینه‌ها", useExpenses(selectStorage)],
  ] as const satisfies readonly [Route, string, StorageStatus][];
  const own = stores.find(([path]) => path === current)?.[2];
  const loading =
    own?.phase === "loading" ||
    (current === "dashboard" &&
      stores.some(([, , s]) => s.phase === "loading"));
  const blocked = own && !canEdit(own.phase);
  return (
    <>
      <nav>
        <strong>
          <a href={hrefFor("dashboard")} aria-label="روزین، صفحهٔ اصلی">
            <RoozinLogo />
          </a>
        </strong>
        {routeNames.map((name) => {
          const [Icon] = pages[name];
          return (
            <a
              key={name}
              href={hrefFor(name)}
              aria-current={current === name ? "page" : undefined}
              className={name === "ui" ? "demo-link" : "page-link"}
            >
              <Icon aria-hidden />
              {routes[name]}
            </a>
          );
        })}
        <ThemeSwitch />
        <small className="storage">
          <HardDrive />
          ذخیره روی دستگاه
        </small>
      </nav>
      <main>
        <ErrorBoundary key={current}>
          {stores.map(([path, label, { phase, retry }]) => {
            if (phase === "ready" || phase === "loading" || phase === "saving")
              return null;
            return (
              <Alert key={path} tone="danger">
                {label} — {messages[phase]}{" "}
                {current === "dashboard" &&
                  phase !== "unsaved" &&
                  "آمار این بخش ناقص است. "}
                <button type="button" onClick={retry}>
                  تلاش دوباره
                </button>
              </Alert>
            );
          })}
          {loading ? (
            <Spinner />
          ) : blocked ? null : (
            <Suspense fallback={<Spinner />}>
              <View />
            </Suspense>
          )}
        </ErrorBoundary>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Direction.Provider dir="rtl">
    <App />
    <ModalServiceHost />
    <NativeModalServiceHost />
  </Direction.Provider>,
);
