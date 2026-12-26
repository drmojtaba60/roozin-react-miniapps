import { ErrorBoundary } from "../../libs/shared/ui";
import { lazy, Suspense } from "react";
import { UIProvider, Spinner, Alert } from "../../libs/shared/ui";
import { createRoot } from "react-dom/client";
import { useSyncExternalStore } from "react";
import { CalendarDays, ListChecks, HardDrive } from "lucide-react";
import { RoozinLogo } from "../../libs/shared/ui/brand";
import { Calendar } from "../../libs/features/calendar";
import { Tasks, tasksPath } from "../../libs/features/tasks";
import { canEdit, type StorageStatus } from "../../libs/shared/storage";
import { useTasks } from "../../libs/features/tasks";
import { useMeetings } from "../../libs/features/calendar";
import { useHabits } from "../../libs/features/habits";
import { useNotes } from "../../libs/features/notes";
import { useExpenses } from "../../libs/features/expenses";
import "@fontsource-variable/vazirmatn";
import "./style.css";
function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
import {
  NotebookPen,
  Repeat2,
  Wallet,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { Dashboard } from "../../libs/features/dashboard";
import { Notes } from "../../libs/features/notes";
import { Habits } from "../../libs/features/habits";
import { Expenses } from "../../libs/features/expenses";
import "./mini.css";
import { ThemeSwitch } from "./ThemeSwitch";
import "./theme.css";
const TeamPage = lazy(() => import("./TeamPage"));
const pages = [
  ["#/dashboard", "داشبورد", LayoutDashboard, Dashboard],
  ["#/calendar", "تقویم ماهانه", CalendarDays, Calendar],
  [tasksPath, "کارهای من", ListChecks, Tasks],
  ["#/notes", "یادداشت‌ها", NotebookPen, Notes],
  ["#/habits", "عادت‌ها", Repeat2, Habits],
  ["#/expenses", "هزینه‌ها", Wallet, Expenses],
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
  <UIProvider>
    <App />
  </UIProvider>,
);
