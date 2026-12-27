import { create } from "zustand";
import { schema, reduce, seed, type Action, type Data } from "./model";
const key = "madar.commerce.v1";
function read() {
  const raw = localStorage.getItem(key);
  return raw === null ? seed() : schema.parse(JSON.parse(raw));
}
type Store = {
  data: Data;
  error: string;
  run: (action: Action) => Promise<boolean>;
  sync: () => void;
};
const invalid = "خواندن داده‌های محلی ممکن نشد. اطلاعات قبلی بازنویسی نمی‌شود.";
export const useShop = create<Store>((set) => {
  let data = seed(),
    error = "";
  try {
    data = read();
  } catch {
    error = invalid;
  }
  return {
    data,
    error,
    sync() {
      try {
        set({ data: read(), error: "" });
      } catch {
        set({ error: invalid });
      }
    },
    async run(action) {
      function write() {
        const current = read(),
          data = schema.parse(reduce(current, action));
        localStorage.setItem(key, JSON.stringify(data));
        set({ data, error: "" });
        return true;
      }
      try {
        return navigator.locks
          ? await navigator.locks.request(key, write)
          : write();
      } catch (e) {
        set({
          error:
            e instanceof SyntaxError ||
            e instanceof DOMException ||
            (e instanceof Error && e.name === "ZodError")
              ? "ذخیره ممکن نشد. فضای مرورگر و داده‌ها را بررسی کنید."
              : (e as Error).message,
        });
        return false;
      }
    },
  };
});
window.addEventListener("storage", (e) => {
  if (!e.key || e.key === key) useShop.getState().sync();
});
window.addEventListener("pageshow", () => useShop.getState().sync());
