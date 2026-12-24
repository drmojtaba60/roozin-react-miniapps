import { ErrorBoundary } from "../../libs/shared/ui";
import { lazy, Suspense } from "react";
import { UIProvider, Spinner, Alert } from "../../libs/shared/ui";
import { createRoot } from "react-dom/client";
import { useSyncExternalStore } from "react";
import { CalendarDays, ListChecks, HardDrive } from "lucide-react";
import { RoozinLogo } from "../../libs/shared/ui/brand";
import { Calendar } from "../../libs/features/calendar";
import { Tasks, tasksPath } from "../../libs/features/tasks";
import { status } from "../../libs/shared";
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
function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [current, , , View] = pages.find(([path]) => path === hash) ?? pages[0];
  // بازیابی IndexedDB ناهمگام است. تا پایان آن فرم‌ها را نمایش نمی‌دهیم
  // تا ثبت زودهنگام روی فهرست خالی، داده‌های ذخیره‌شده را بازنویسی نکند.
  const { ready, error } = status();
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
          {error && (
            <Alert tone="danger">
              ذخیره یا بازیابی اطلاعات ناموفق بود. دسترسی مرورگر به فضای
              ذخیره‌سازی را بررسی کنید.
            </Alert>
          )}
          {hash === "#/ui" ? (
            <Suspense fallback={<Spinner />}>
              <Gallery />
            </Suspense>
          ) : ready ? (
            <Suspense fallback={<Spinner />}>
              <View />
            </Suspense>
          ) : (
            !error && <Spinner />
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
