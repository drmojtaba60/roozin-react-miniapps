import { useEffect, useState } from "react";
import { Session } from "../../ui/Session";
import { apiError, signalChange } from "../../data/profiles";
import {
  branch,
  commit,
  trail,
  type Catalog,
  type Category,
  type Product,
  type Change,
} from "../../data/inventory";
import {
  galleryApi,
  imageUrl,
  initial,
  type Picture,
} from "../../data/gallery";
import {
  Art,
  InventoryView,
  Sheet,
  useInventory,
} from "../../ui/InventoryView";
type Mode = { snapshot: Catalog; existing: boolean } & (
  { kind: "product"; record: Product } | { kind: "category"; record: Category }
);
export default function Manager() {
  return <Session scope="admin">{(user) => <Admin key={user.id} />}</Session>;
}
function Admin() {
  const catalog = useInventory(true);
  const [mode, open] = useState<Mode>(),
    [notice, notify] = useState("");
  return (
    <>
      {notice && <p role="status">{notice}</p>}
      <InventoryView
        catalog={catalog}
        manage={{
          category(parent, value) {
            notify("");
            open({
              snapshot: catalog.data!,
              kind: "category",
              existing: !!value,
              record: value ?? { id: -1, name: "", parent, active: true },
            });
          },
          product(parent, value) {
            notify("");
            open({
              snapshot: catalog.data!,
              kind: "product",
              existing: !!value,
              record: value ?? {
                id: -1,
                title: "",
                sku: "",
                category: parent ?? catalog.data!.categories[0].id,
                active: false,
                price: 0,
                stock: 0,
                description: "",
                image: null,
              },
            });
          },
        }}
      />
      {mode && (
        <Editor
          initialMode={mode}
          close={(saved) => {
            open(undefined);
            catalog.reload();
            if (saved) {
              notify("تغییرات کاتالوگ ذخیره شد.");
              signalChange();
            }
          }}
        />
      )}
    </>
  );
}
function Editor({
  initialMode,
  close,
}: {
  initialMode: Mode;
  close: (saved: boolean) => void;
}) {
  const [mode, set] = useState(initialMode),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const categories = mode.snapshot.categories;
  const blocked =
    mode.kind === "category" && mode.existing
      ? branch(categories, mode.record.id)
      : new Set();
  const options = categories
    .filter((c) => !blocked.has(c.id))
    .map((c) => (
      <option key={c.id} value={c.id}>
        {trail(categories, c.id)
          .map((a) => a.name)
          .join(" / ")}
        {!c.active && " (پنهان)"}
      </option>
    ));
  const id = mode.existing ? mode.record.id : undefined;
  async function save(change: Change) {
    if (busy) return;
    lock(true);
    warn("");
    try {
      await commit(mode.snapshot.version, change);
      close(true);
    } catch (e) {
      const failure = apiError(e);
      warn(
        failure.status === 409
          ? "کاتالوگ تغییر کرده است. فرم را ببندید و نسخه جدید را بررسی کنید."
          : failure.message,
      );
    } finally {
      lock(false);
    }
  }
  return (
    <Sheet
      title={
        (mode.existing ? "ویرایش " : "افزودن ") +
        (mode.kind === "product" ? "محصول" : "دسته")
      }
      close={() => {
        if (!busy) close(false);
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(
            mode.kind === "product"
              ? { action: "product", id, product: mode.record }
              : { action: "category", id, category: mode.record },
          );
        }}
      >
        <fieldset disabled={busy}>
          {mode.kind === "category" ? (
            <>
              <label>
                نام دسته
                <input
                  required
                  maxLength={60}
                  value={mode.record.name}
                  onChange={(e) =>
                    set({
                      ...mode,
                      record: { ...mode.record, name: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                دستهٔ والد
                <select
                  value={mode.record.parent ?? ""}
                  onChange={(e) =>
                    set({
                      ...mode,
                      record: {
                        ...mode.record,
                        parent: +e.target.value || null,
                      },
                    })
                  }
                >
                  <option value="">ریشهٔ درخت</option>
                  {options}
                </select>
              </label>
              <small>
                پنهان‌کردن دسته تمام زیرشاخه‌ها و محصولات آن را از ویترین خارج
                می‌کند.
              </small>
            </>
          ) : (
            <ProductForm
              p={mode.record}
              options={options}
              patch={(values) =>
                set({ ...mode, record: { ...mode.record, ...values } })
              }
            />
          )}
          <label>
            <input
              type="checkbox"
              checked={mode.record.active}
              onChange={(e) =>
                set({
                  ...mode,
                  record: { ...mode.record, active: e.target.checked },
                } as Mode)
              }
            />{" "}
            فعال در ویترین
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="skuLine">
            <button className="skuMain">ذخیره تغییرات</button>
            {id !== undefined && (
              <button
                type="button"
                className="skuDanger"
                onClick={() => {
                  if (confirm("این مورد حذف شود؟"))
                    void save({
                      id,
                      action:
                        mode.kind === "category"
                          ? "deleteCategory"
                          : "deleteProduct",
                    });
                }}
              >
                حذف
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </Sheet>
  );
}
function ProductForm({
  p,
  options,
  patch,
}: {
  p: Product;
  options: React.ReactNode;
  patch: (values: Partial<Product>) => void;
}) {
  const [gallery, show] = useState(false),
    [pics, list] = useState<Picture[]>([]),
    [query, search] = useState(""),
    [page, turn] = useState(1),
    [total, count] = useState(0),
    [error, warn] = useState("");
  useEffect(() => {
    if (!gallery) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await galleryApi.list(
          "admin",
          { ...initial, page, q: query },
          ctrl.signal,
        );
        if (!ctrl.signal.aborted) {
          list(result.items);
          count(result.total);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }, 180);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [page, query, gallery]);
  return (
    <>
      <label>
        نام محصول
        <input
          maxLength={110}
          required
          value={p.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="skuPair">
        <label>
          کد یکتا (SKU)
          <input
            dir="ltr"
            maxLength={40}
            required
            value={p.sku}
            onChange={(e) => patch({ sku: e.target.value })}
          />
        </label>
        <label>
          دسته‌بندی
          <select
            value={p.category}
            onChange={(e) => patch({ category: +e.target.value })}
          >
            {options}
          </select>
        </label>
      </div>
      <div className="skuPair">
        <label>
          قیمت (تومان)
          <input
            required
            type="number"
            min={1}
            max={100000000000}
            value={p.price || ""}
            onChange={(e) => patch({ price: +e.target.value })}
          />
        </label>
        <label>
          موجودی
          <input
            required
            type="number"
            min={0}
            max={1000000}
            value={p.stock}
            onChange={(e) => patch({ stock: +e.target.value })}
          />
        </label>
      </div>
      <label>
        توضیحات
        <textarea
          maxLength={1500}
          rows={3}
          value={p.description}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </label>
      <div className="skuLine">
        {p.image && <Art item={p} admin />}
        <button type="button" onClick={() => show(!gallery)}>
          {gallery ? "بستن گالری" : "انتخاب تصویر از گالری"}
        </button>
        {p.image && (
          <button type="button" onClick={() => patch({ image: null })}>
            حذف تصویر
          </button>
        )}
        <a href="/admin/gallery/" target="_blank" rel="noreferrer">
          آپلود تصویر ↗
        </a>
      </div>
      {gallery && (
        <>
          <input
            type="search"
            maxLength={100}
            placeholder="جست‌وجو در گالری"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              turn(1);
            }}
          />
          {error && <p role="alert">{error}</p>}
          <div className="skuPhotos">
            {pics.map((pic) => (
              <button
                type="button"
                key={pic.id}
                onClick={() => {
                  patch({ image: pic.id });
                  show(false);
                }}
              >
                <img src={imageUrl("admin", pic, true)} alt={pic.name} />
              </button>
            ))}
          </div>
          <div className="skuLine">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => turn(page - 1)}
            >
              قبلی
            </button>
            <button
              type="button"
              disabled={page * initial.size >= total}
              onClick={() => turn(page + 1)}
            >
              بعدی
            </button>
          </div>
        </>
      )}
      <small>
        تصویر محصول فعال در دسترس عموم است. برای انتشار، دسته‌های بالادست هم
        باید فعال باشند.
      </small>
    </>
  );
}
