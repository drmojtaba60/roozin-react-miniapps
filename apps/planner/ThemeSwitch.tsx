import { Monitor, Sun, Moon } from "lucide-react";
import { useLayoutEffect, useState } from "react";

const options = [
  ["system", "سیستم", Monitor],
  ["light", "روشن", Sun],
  ["dark", "تاریک", Moon],
] as const;
type Preference = (typeof options)[number][0];
const key = "roozin.theme";

function readPreference(): Preference {
  try {
    const value = localStorage.getItem(key);
    if (value === "dark" || value === "light") return value;
  } catch {
    // انتخاب در حافظهٔ همین صفحه همچنان قابل استفاده است.
  }
  return "system";
}

export function ThemeSwitch() {
  const [mode, setMode] = useState(readPreference);
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    // ترجیح «سیستم» را از رنگ فعلی جدا نگه می‌داریم تا با تغییر سیستم از بین نرود.
    const system = matchMedia("(prefers-color-scheme: dark)");
    function apply() {
      const dark = mode === "system" ? system.matches : mode === "dark";
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", dark ? "#10131f" : "#6846d9");
    }
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) {
        setMode(readPreference());
        setFailed(false);
      }
    }
    apply();
    if (mode === "system") system.addEventListener("change", apply);
    window.addEventListener("storage", sync);
    return () => {
      system.removeEventListener("change", apply);
      window.removeEventListener("storage", sync);
    };
  }, [mode]);

  function select(next: Preference) {
    setMode(next);
    try {
      localStorage.setItem(key, next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  return (
    <>
      <div className="theme-switch" role="group" aria-label="انتخاب تم">
        {options.map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={mode === value}
            onClick={() => select(value)}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      {failed && <span role="status">ذخیرهٔ تم در مرورگر ممکن نیست.</span>}
    </>
  );
}
