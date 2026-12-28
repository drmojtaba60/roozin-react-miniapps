import { useEffect, useRef, useState } from "react";
import {
  CloudUpload,
  FileText,
  RotateCcw,
  X,
  CheckCircle2,
} from "lucide-react";
import { fileSize, percent, validateFile } from "./upload";
import "./uploader.css";
type Row = {
  file: File;
  id: string;
  loaded: number;
  state: "queued" | "sending" | "done" | "failed" | "cancelled" | "invalid";
  message?: string;
};
type Props<T> = {
  maxBytes: number;
  upload: (
    file: File,
    id: string,
    signal: AbortSignal,
    progress: (loaded: number) => void,
  ) => Promise<T>;
  onUploaded: (value: T) => void;
  onUncertain?: () => void;
};
export function FileUploader<T>({
  maxBytes,
  upload,
  onUploaded,
  onUncertain,
}: Props<T>) {
  const [rows, set] = useState<Row[]>([]),
    [hover, highlight] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    running = useRef(new Map<string, AbortController>());
  function add(files: FileList) {
    const batch = Array.from(files, (file) => {
      const message = validateFile(file, maxBytes);
      return {
        file,
        id: crypto.randomUUID(),
        loaded: 0,
        state: message ? "invalid" : "queued",
        message,
      } as Row;
    });
    set((old) => [...old, ...batch]);
  }
  function update(id: string, patch: Partial<Row>) {
    set((old) => old.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }
  useEffect(() => {
    const active = running.current;
    return () => {
      active.forEach((c) => c.abort());
      active.clear();
    };
  }, []);
  useEffect(() => {
    const active = running.current;
    async function start({ file, id }: Row) {
      const ctrl = new AbortController();
      active.set(id, ctrl);
      update(id, { state: "sending" });
      try {
        const value = await upload(file, id, ctrl.signal, (loaded) => {
          if (active.get(id) === ctrl && !ctrl.signal.aborted)
            update(id, { loaded: Math.min(file.size, loaded) });
        });
        if (active.get(id) !== ctrl) return;
        update(id, { state: "done", loaded: file.size });
        onUploaded(value);
      } catch (e) {
        if (active.get(id) !== ctrl) return;
        update(
          id,
          ctrl.signal.aborted
            ? { state: "cancelled", message: "لغو شد" }
            : {
                state: "failed",
                message: e instanceof Error ? e.message : "ارسال ناموفق",
              },
        );
        onUncertain?.();
      } finally {
        active.delete(id);
      }
    }
    for (const row of rows) {
      if (active.size >= 3) break;
      if (row.state === "queued" && !active.has(row.id)) void start(row);
    }
  }, [rows, upload, onUploaded, onUncertain]);
  return (
    <section className="fileUploader" aria-label="آپلود فایل">
      <input
        hidden
        ref={input}
        type="file"
        multiple
        onChange={(e) => {
          if (e.target.files) add(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        className="fileDrop"
        data-hover={hover}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          highlight(true);
        }}
        onDragLeave={() => highlight(false)}
        onDrop={(e) => {
          e.preventDefault();
          highlight(false);
          add(e.dataTransfer.files);
        }}
      >
        <CloudUpload />
        <strong>فایل‌ها را اینجا رها کنید</strong>
        <small>
          انتخاب چند فایل · حداکثر {fileSize(maxBytes)} برای هر فایل
        </small>
        <span>انتخاب فایل</span>
      </button>
      {rows.length > 0 && (
        <div className="fileHeading">
          <strong>صف ارسال</strong>
          <small role="status">
            {rows.filter((r) => r.state === "done").length.toLocaleString("fa")}{" "}
            از {rows.length.toLocaleString("fa")} ذخیره شد
          </small>
          <button
            type="button"
            onClick={() =>
              set((old) =>
                old.filter(
                  (r) => r.state === "sending" || r.state === "queued",
                ),
              )
            }
          >
            پاک‌کردن سوابق
          </button>
        </div>
      )}
      {rows.map(({ file, id, loaded, state, message }) => {
        const n = percent(loaded, file.size),
          busy = state === "sending",
          pending = state === "queued";
        return (
          <div className="fileRow" key={id} data-state={state}>
            {state === "done" ? <CheckCircle2 /> : <FileText />}
            <div>
              <bdi>{file.name}</bdi>
              <small>
                {fileSize(loaded)} از {fileSize(file.size)} ·{" "}
                {busy
                  ? n === 100
                    ? "در انتظار تأیید سرور"
                    : "در حال ارسال"
                  : pending
                    ? "در صف"
                    : state === "done"
                      ? "ذخیره شد"
                      : message}
              </small>
              <progress
                aria-label={file.name}
                value={loaded}
                max={file.size || 1}
              />
            </div>
            <strong>{n.toLocaleString("fa")}٪</strong>
            {(state === "failed" || state === "cancelled") && (
              <button
                type="button"
                aria-label={"تلاش مجدد " + file.name}
                onClick={() =>
                  update(id, { loaded: 0, state: "queued", message: "" })
                }
              >
                <RotateCcw />
              </button>
            )}
            {!(busy && n === 100) && (
              <button
                type="button"
                aria-label={
                  (busy || pending ? "لغو " : "برداشتن از صف ") + file.name
                }
                onClick={() =>
                  busy
                    ? running.current.get(id)?.abort()
                    : pending
                      ? update(id, { state: "cancelled", message: "لغو شد" })
                      : set((old) => old.filter((r) => r.id !== id))
                }
              >
                <X />
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
