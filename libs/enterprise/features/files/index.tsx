import { useState, useEffect, useCallback } from "react";
import { Download, HardDrive, RefreshCw, Trash2, FileText } from "lucide-react";
import { Session } from "../../ui/Session";
import { FileUploader } from "../../ui/FileUploader";
import { fileSize } from "../../ui/upload";
import { filesApi, limit, type StoredFile } from "../../data/files";
import {
  apiError,
  signalChange,
  useRefresh,
  type Scope,
} from "../../data/profiles";
export default function Files({ scope }: { scope: Scope }) {
  return (
    <Session scope={scope}>
      {(user, refresh) => (
        <Library key={user.id} scope={scope} refresh={refresh} />
      )}
    </Session>
  );
}
function Library({ scope, refresh }: { scope: Scope; refresh: () => void }) {
  const [files, set] = useState<StoredFile[]>([]),
    [error, warn] = useState(""),
    [revision, rev] = useState(0),
    [loading, wait] = useState(true);
  const reload = useCallback(() => rev((i) => i + 1), []);
  useRefresh(reload);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      wait(true);
      try {
        const result = await filesApi(scope).list(ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(result);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) {
          const failure = apiError(e);
          warn(failure.message);
          if (failure.status === 401) refresh();
        }
      } finally {
        if (!ctrl.signal.aborted) wait(false);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [scope, refresh, revision]);
  const api = filesApi(scope),
    used = files.reduce((sum, f) => sum + f.size, 0);
  function changed() {
    reload();
    signalChange();
  }
  async function remove(file: StoredFile) {
    if (!confirm("فایل «" + file.name + "» حذف شود؟")) return;
    try {
      await api.remove(file.id);
      changed();
    } catch (e) {
      warn(apiError(e).message);
    }
  }
  return (
    <div className="fileLibrary grid gap-5 min-w-0">
      <section className="fileHero">
        <HardDrive />
        <div>
          <h1>فایل‌های من</h1>
          <p>فضای خصوصی حساب شما</p>
        </div>
        <div>
          <strong>{fileSize(used)} از ۱۰۰ مگابایت</strong>
          <progress aria-label="فضای مصرف‌شده" value={used} max={limit * 10} />
        </div>
      </section>
      <FileUploader
        maxBytes={limit}
        upload={api.upload}
        onUploaded={changed}
        onUncertain={reload}
      />
      <section className="fileArchive">
        <div className="fileHeading">
          <strong>فایل‌های ذخیره‌شده</strong>
          <small>{files.length.toLocaleString("fa")} فایل</small>
          <button aria-label="تازه‌سازی" onClick={reload}>
            <RefreshCw />
          </button>
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          !files.length && (
            <p>{loading ? "در حال دریافت…" : "هنوز فایلی ذخیره نکرده‌اید."}</p>
          )
        )}
        {files.map((f) => (
          <div key={f.id} className="fileRow">
            <FileText />
            <div>
              <bdi>{f.name}</bdi>
              <small>
                {fileSize(f.size)} ·{" "}
                {new Date(f.created).toLocaleString("fa-IR")}
              </small>
            </div>
            <a
              href={api.download(f.id)}
              download={f.name}
              aria-label={"دانلود " + f.name}
            >
              <Download />
            </a>
            <button aria-label={"حذف " + f.name} onClick={() => remove(f)}>
              <Trash2 />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
