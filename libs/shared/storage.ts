import { get, update } from "idb-keyval";
import { create } from "zustand";
import { z } from "zod";

const version = 1;
const envelope = z.looseObject({
  version: z.int().nonnegative().default(0),
  state: z.looseObject({ items: z.array(z.unknown()) }),
});
type Phase =
  | "loading"
  | "ready"
  | "readError"
  | "invalid"
  | "future"
  | "migrationError"
  | "saving"
  | "unsaved";
export type StorageStatus = { phase: Phase; retry: () => Promise<void> };
type Database = {
  get: (name: string) => Promise<unknown>;
  update: (
    name: string,
    change: (previous: unknown) => string,
  ) => Promise<void>;
};
export function canEdit(phase: Phase) {
  return phase === "ready" || phase === "saving" || phase === "unsaved";
}
type State<T> = {
  items: T[];
  storage: StorageStatus;
  save: (item: T) => void;
  remove: (id: string) => void;
};

export function collection<T extends { id: string }>(
  name: string,
  schema: z.ZodType<T>,
  migrateV0: (item: T) => T = (item) => item,
  db: Database = { get, update },
) {
  let original: string | undefined;
  let data: z.infer<typeof envelope> = { version, state: { items: [] } };
  const store = create<State<T>>(() => ({
    items: [],
    storage: { phase: "loading", retry },
    save: (item) =>
      change((items) => [item, ...items.filter((i) => i.id !== item.id)]),
    remove: (id) => change((items) => items.filter((i) => i.id !== id)),
  }));

  function mark(phase: Phase) {
    store.setState({ storage: { phase, retry } });
  }

  // مقایسه و نوشتن در یک تراکنش، برای جلوگیری از بازنویسی تغییر تب دیگر.
  async function write(items: T[]) {
    const next = JSON.stringify({
      ...data,
      version,
      state: { ...data.state, items },
    });
    await db.update(name, (current) => {
      if (current !== original) throw new Error("Storage changed");
      return next;
    });
    original = next;
  }

  async function load() {
    mark("loading");
    let raw: unknown;
    try {
      raw = await db.get(name);
    } catch {
      return mark("readError");
    }
    if (raw === undefined) {
      original = undefined;
      data = { version, state: { items: [] } };
      return mark("ready");
    }
    if (typeof raw !== "string") return mark("invalid");
    let items: T[];
    try {
      data = envelope.parse(JSON.parse(raw));
      if (data.version > version) return mark("future");
      // خروجی تبدیل‌های فرم را جایگزین دادهٔ اصلی نمی‌کنیم تا فیلدهای اضافی حفظ شوند.
      schema.array().parse(data.state.items);
      items = data.state.items as T[];
      if (new Set(items.map((i) => i.id)).size !== items.length)
        return mark("invalid");
      if (data.version === 0) {
        items = items.map(migrateV0);
        schema.array().parse(items);
      }
    } catch {
      return mark("invalid");
    }
    original = raw;
    if (data.version !== version) {
      try {
        await write(items);
      } catch {
        return mark("migrationError");
      }
    }
    store.setState({ items, storage: { phase: "ready", retry } });
  }

  // تغییرهای حین نوشتن را در آخرین فهرست جمع می‌کنیم.
  async function flush() {
    mark("saving");
    try {
      let snapshot;
      do {
        snapshot = store.getState().items;
        await write(snapshot);
      } while (snapshot !== store.getState().items);
      mark("ready");
    } catch {
      mark("unsaved");
    }
  }

  function change(edit: (items: T[]) => T[]) {
    const {
      items,
      storage: { phase },
    } = store.getState();
    if (!canEdit(phase)) return;
    store.setState({ items: edit(items) });
    if (phase !== "saving") void flush();
  }

  async function retry() {
    const { phase } = store.getState().storage;
    if (phase === "unsaved") return flush();
    if (phase !== "ready" && phase !== "loading" && phase !== "saving")
      await load();
  }

  void load();
  return store;
}
