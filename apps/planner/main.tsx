import { createRoot } from "react-dom/client";
import { useSyncExternalStore } from "react";
import { CalendarDays, ListChecks, Layers, HardDrive } from "lucide-react";
import { Calendar } from "../../libs/features/calendar";
import { Tasks, tasksPath } from "../../libs/features/tasks";
import { status } from "../../libs/shared";
import "@fontsource-variable/vazirmatn";
import "./style.css";
function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
function App() {
  const tasks = useSyncExternalStore(
    subscribe,
    () => location.hash === tasksPath,
  );
  // بازیابی IndexedDB ناهمگام است. تا پایان آن فرم‌ها را نمایش نمی‌دهیم
  // تا ثبت زودهنگام روی فهرست خالی، داده‌های ذخیره‌شده را بازنویسی نکند.
  const { ready, error } = status();
  return (
    <>
      <nav>
        <strong>
          <i>
            <Layers />
          </i>
          روزین
        </strong>
        <button
          className={!tasks ? "active" : ""}
          onClick={() => (location.hash = "#/calendar")}
        >
          <CalendarDays />
          تقویم ماهانه
        </button>
        <button
          className={tasks ? "active" : ""}
          onClick={() => (location.hash = tasksPath)}
        >
          <ListChecks />
          کارهای من
        </button>
        <small className="mr-auto">
          <HardDrive />
          ذخیره روی دستگاه
        </small>
      </nav>
      <main>
        {error && (
          <p role="alert">
            ذخیره یا بازیابی اطلاعات ناموفق بود. دسترسی مرورگر به فضای
            ذخیره‌سازی را بررسی کنید.
          </p>
        )}
        {ready ? (
          tasks ? (
            <Tasks />
          ) : (
            <Calendar />
          )
        ) : (
          !error && "در حال بارگذاری…"
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
