import { NativeModalServiceHost } from "../../libs/shared/ui/NativeModalServiceHost";
import { ModalServiceHost } from "../../libs/shared/ui/ModalServiceHost";
import { Direction } from "radix-ui";
import "../../libs/shared/ui/styles";
import { ErrorBoundary } from "../../libs/shared/ui/advanced";
import { lazy, Suspense, useSyncExternalStore } from "react";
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
  Blocks,
  Columns3,
  Users,
} from "lucide-react";
import { Dashboard } from "../../libs/features/dashboard";
import "./mini.css";
import { ThemeSwitch } from "./ThemeSwitch";
import "./theme.css";
import { tasksPath } from "../../libs/features/tasks/router";

// داشبورد برای نمایش آمار به مخزن‌ها نیاز دارد. نمای هر بخش فقط با باز شدن همان مسیر دریافت می‌شود.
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
const pages = [
  ["#/dashboard", "داشبورد", LayoutDashboard, Dashboard],
  ["#/calendar", "تقویم ماهانه", CalendarDays, Calendar],
  [tasksPath, "کارهای من", ListChecks, Tasks],
  ["#/notes", "یادداشت‌ها", NotebookPen, Notes],
  ["#/habits", "عادت‌ها", Repeat2, Habits],
  ["#/expenses", "هزینه‌ها", Wallet, Expenses],
  ["#/karbon", "کاربن", Columns3, Karbon],
  ["#/team", "تیم و محصولات", Users, TeamPage],
] as const;
const Gallery = lazy(() => import("../../libs/shared/gallery"));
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
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}

function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [current, , , View] = pages.find(([path]) => path === hash) ?? pages[0];
  const stores = [
    [tasksPath, "کارها", useTasks(selectStorage)],
    ["#/calendar", "ملاقات‌ها", useMeetings(selectStorage)],
    ["#/notes", "یادداشت‌ها", useNotes(selectStorage)],
    ["#/habits", "عادت‌ها", useHabits(selectStorage)],
    ["#/expenses", "هزینه‌ها", useExpenses(selectStorage)],
  ] as const;
  const own = stores.find(([path]) => path === current)?.[2];
  const loading =
    own?.phase === "loading" ||
    (current === "#/dashboard" &&
      stores.some(([, , s]) => s.phase === "loading"));
  const blocked = own && !canEdit(own.phase);
  return (
    <>
      <nav>
        <strong>
          <a href="#/dashboard" aria-label="روزین، صفحهٔ اصلی">
            <RoozinLogo />
          </a>
        </strong>
        {pages.map(([path, label, Icon]) => (
          <button
            key={path}
            aria-current={
              hash !== "#/ui" && current === path ? "page" : undefined
            }
            className={hash !== "#/ui" && current === path ? "active" : ""}
            onClick={() => (location.hash = path)}
          >
            <Icon />
            {label}
          </button>
        ))}
        <a
          className="demo-link"
          href="#/ui"
          aria-current={hash === "#/ui" ? "page" : undefined}
        >
          <Blocks aria-hidden /> دموی کامپوننت‌ها
        </a>
        <ThemeSwitch />
        <small className="storage">
          <HardDrive />
          ذخیره روی دستگاه
        </small>
      </nav>
      <main>
        <ErrorBoundary key={hash}>
          {stores.map(([path, label, { phase, retry }]) => {
            if (phase === "ready" || phase === "loading" || phase === "saving")
              return null;
            return (
              <Alert key={path} tone="danger">
                {label} — {messages[phase]}{" "}
                {current === "#/dashboard" &&
                  hash !== "#/ui" &&
                  phase !== "unsaved" &&
                  "آمار این بخش ناقص است. "}
                <button type="button" onClick={retry}>
                  تلاش دوباره
                </button>
              </Alert>
            );
          })}
          {hash === "#/ui" ? (
            <Suspense fallback={<Spinner />}>
              <Gallery />
            </Suspense>
          ) : loading ? (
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
