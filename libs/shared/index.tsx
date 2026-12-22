import { get, set, del } from "idb-keyval";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
export { Modal } from "./ui/overlays";
export const num = (n: number) =>
  n.toLocaleString("fa", { useGrouping: false });
export const status = create<{ ready: boolean; error: boolean }>(() => ({
  ready: false,
  error: false,
}));
const fail = () => status.setState({ error: true });

/**
 * برای هر فیچر یک مخزن مستقل Zustand می‌سازد.
 * @param name کلید یکتای مجموعه در IndexedDB. تغییر آن بدون انتقال داده،
 * دسترسی فیچر به رکوردهای ذخیره‌شده با کلید قبلی را قطع می‌کند.
 */
export function collection<T extends { id: string }>(name: string) {
  type State = {
    items: T[];
    save: (item: T) => void;
    remove: (id: string) => void;
  };
  return create<State>()(
    persist(
      (update) => ({
        items: [],
        // رکورد با شناسهٔ یکسان به‌طور کامل جایگزین می‌شود و به ابتدای فهرست می‌آید.
        // فراخواننده هنگام ویرایش باید همهٔ فیلدهای رکورد را ارسال کند.
        save: (item) =>
          update((s) => ({
            items: [item, ...s.items.filter((i) => i.id !== item.id)],
          })),
        remove: (id) =>
          update((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      }),
      {
        name,
        // هر کلید، کل مجموعه را به شکل JSON نگه می‌دارد. مقدار غایب در idb-keyval
        // برابر undefined است و برای سازگاری با قرارداد persist به null تبدیل می‌شود.
        storage: createJSONStorage(() => ({
          getItem: (key) => get<string>(key).then((v) => v ?? null),
          // هنگام نوشتن، وضعیت در حافظه قبلاً تغییر کرده است. خطا را به کاربر
          // گزارش می‌دهیم چون تغییر اخیر ممکن است با بارگذاری مجدد از دست برود.
          setItem: (key, v) => set(key, v).catch(fail),
          removeItem: (key) => del(key),
        })),
        // هر مخزن در شروع بازیابی ثبت می‌شود تا آمادگی به تعداد فیچرها وابسته نباشد.
        onRehydrateStorage: () => {
          pending.add(name);
          status.setState({ ready: false });
          return (_, err) => {
            if (err) return fail();
            pending.delete(name);
            if (!pending.size) status.setState({ ready: true });
          };
        },
      },
    ),
  );
}
const pending = new Set<string>();
