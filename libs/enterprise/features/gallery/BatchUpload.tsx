import { useEffect, useRef, useState } from "react";
import { CloudUpload, X, CheckCircle2 } from "lucide-react";
import { galleryApi } from "../../data/gallery";
import { apiError } from "../../data/http";
import { uploadPool, checkFile } from "./media";
type Row = {
  id: number;
  file: File;
  name: string;
  percent: number;
  state: "ready" | "sending" | "done" | "invalid" | "failed";
  error: string;
};
function Thumbnail({ file }: { file: File }) {
  const [url, set] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(file);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return url ? <img loading="lazy" src={url} alt="" /> : null;
}
export function BatchUpload({
  categories,
  close,
  saved,
}: {
  categories: string[];
  close: () => void;
  saved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null),
    next = useRef(0),
    active = useRef<AbortController | null>(null);
  const [rows, set] = useState<Row[]>([]),
    [busy, wait] = useState(false),
    [drag, highlight] = useState(false),
    [category, choose] = useState(""),
    [description, describe] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => {
      active.current?.abort();
      el.close();
    };
  }, []);
  function add(files: FileList) {
    if (busy) return;
    const added = Array.from(files, (file): Row => {
      const error = checkFile(file);
      return {
        id: next.current++,
        file,
        name: file.name.replace(/\.[^.]+$/, "").slice(0, 100),
        percent: 0,
        state: error ? "invalid" : "ready",
        error,
      };
    });
    set((old) => [...old, ...added]);
  }
  function patch(id: number, changes: Partial<Row>) {
    set((old) => old.map((r) => (r.id === id ? { ...r, ...changes } : r)));
  }
  const pending = rows.filter(
    (r) => r.state === "ready" || r.state === "failed",
  );
  const count = rows.filter((r) => r.state === "done").length;
  async function start() {
    if (active.current || !pending.length) return;
    const controller = new AbortController();
    active.current = controller;
    wait(true);
    let changed = false;
    try {
      await uploadPool(
        pending,
        async (row) => {
          patch(row.id, { state: "sending", percent: 0, error: "" });
          try {
            await galleryApi.add(
              { name: row.name.trim(), category: category.trim(), description },
              row.file,
              (percent) =>
                set((old) =>
                  old.map((r) =>
                    r.id === row.id && r.state === "sending"
                      ? { ...r, percent }
                      : r,
                  ),
                ),
              controller.signal,
            );
            patch(row.id, { state: "done", percent: 100 });
            changed = true;
          } catch (e) {
            patch(row.id, { state: "failed", error: apiError(e).message });
          }
        },
        controller.signal,
      );
    } finally {
      active.current = null;
      wait(false);
      if (changed && !controller.signal.aborted) saved();
    }
  }
  return (
    <dialog
      ref={dialog}
      className="photoDialog batch"
      aria-labelledby="queueTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void start();
        }}
      >
        <div className="flex items-center justify-between">
          <h2 id="queueTitle">آپلود گروهی تصاویر</h2>
          <button
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="بستن"
          >
            <X />
          </button>
        </div>
        <input
          hidden
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => {
            if (e.target.files) add(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className="dropArea"
          aria-disabled={busy}
          data-hover={drag}
          onClick={() => {
            if (!busy) input.current?.click();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!busy) {
              e.dataTransfer.dropEffect = "copy";
              highlight(true);
            }
          }}
          onDragLeave={() => highlight(false)}
          onDrop={(e) => {
            e.preventDefault();
            highlight(false);
            add(e.dataTransfer.files);
          }}
        >
          <CloudUpload />
          تصاویر را اینجا رها کنید یا برای انتخاب بزنید
          <small>JPG، PNG و WebP · هر تصویر تا ۲ مگابایت</small>
        </button>
        <div className="batchFields">
          <label>
            دستهٔ مشترک
            <input
              required
              maxLength={50}
              value={category}
              disabled={busy}
              list="batchCats"
              placeholder="انتخاب یا ایجاد دسته"
              onChange={(e) => choose(e.target.value)}
            />
          </label>
          <datalist id="batchCats">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <label>
            توضیحات مشترک
            <input
              maxLength={500}
              disabled={busy}
              value={description}
              placeholder="اختیاری"
              onChange={(e) => describe(e.target.value)}
            />
          </label>
        </div>
        <div className="batchRows">
          {rows.map((r) => (
            <div key={r.id} className="batchRow" data-state={r.state}>
              {r.state === "invalid" ? <X /> : <Thumbnail file={r.file} />}
              <div>
                <input
                  aria-label={"نام " + r.file.name}
                  required
                  maxLength={100}
                  disabled={busy || r.state === "done" || r.state === "invalid"}
                  value={r.name}
                  onChange={(e) => patch(r.id, { name: e.target.value })}
                />
                <progress
                  value={r.percent}
                  max={100}
                  aria-label={"پیشرفت " + r.name}
                />
                <small>
                  {r.error ||
                    (r.state === "done"
                      ? "منتشر شد"
                      : r.state === "sending"
                        ? r.percent === 99
                          ? "در انتظار تأیید سرور"
                          : "در حال ارسال"
                        : "در صف")}
                </small>
              </div>
              <b>{r.percent.toLocaleString("fa")}٪</b>
              {r.state === "done" ? (
                <CheckCircle2 />
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={"حذف از صف " + r.name}
                  onClick={() => set((old) => old.filter((i) => i.id !== r.id))}
                >
                  <X />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="batchSummary">
          <span aria-live="polite">
            {count.toLocaleString("fa")} از {rows.length.toLocaleString("fa")}{" "}
            منتشر شد
          </span>
          {count && count === rows.length ? (
            <button type="button" className="primary" onClick={close}>
              پایان
            </button>
          ) : (
            <button
              className="primary"
              disabled={
                busy ||
                !pending.length ||
                !category.trim() ||
                pending.some((r) => !r.name.trim())
              }
            >
              {busy
                ? "در حال ارسال…"
                : pending.some((r) => r.state === "failed")
                  ? "ارسال مجدد موارد باقی‌مانده"
                  : "آپلود و انتشار"}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
