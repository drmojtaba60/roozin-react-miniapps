import { useCallback, useEffect, useState } from "react";
import { LayoutGrid, List, RefreshCw, Search, UsersRound } from "lucide-react";
import { Session, Avatar } from "../../ui/Session";
import {
  memberApi,
  apiError,
  useRefresh,
  type Member,
  HttpError,
} from "../../data/profiles";
function Users({ refresh }: { refresh: () => void }) {
  const [query, search] = useState(""),
    [page, move] = useState(1),
    [list, view] = useState(false),
    [revision, reload] = useState(0);
  const [data, set] = useState<{ items: Member[]; total: number }>(),
    [error, warn] = useState(""),
    [loading, wait] = useState(true);
  const update = useCallback(() => reload((v) => v + 1), []);
  useRefresh(update);
  const size = 9;
  useEffect(() => {
    const controller = new AbortController();
    wait(true);
    const id = setTimeout(async () => {
      try {
        const result = await memberApi.users(
          { q: query, page, size },
          controller.signal,
        );
        if (!controller.signal.aborted) {
          set(result);
          warn("");
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          warn(apiError(e).message);
          if (e instanceof HttpError && e.status === 401) refresh();
        }
      } finally {
        if (!controller.signal.aborted) wait(false);
      }
    }, 220);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [query, page, revision, refresh]);
  return (
    <>
      <div className="directoryHead">
        <UsersRound />
        <div>
          <h1>کاربران سامانه</h1>
          <p>{data?.total.toLocaleString("fa") ?? "…"} حساب کاربری</p>
        </div>
      </div>
      <div className="directoryTools card flex items-center flex-wrap gap-2">
        <Search />
        <input
          className="grow"
          type="search"
          maxLength={80}
          aria-label="جست‌وجوی کاربران"
          placeholder="نام، شهر یا ایمیل…"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            move(1);
          }}
        />
        <button
          aria-pressed={!list}
          aria-label="نمای کارت"
          onClick={() => view(false)}
        >
          <LayoutGrid />
        </button>
        <button
          aria-pressed={list}
          aria-label="نمای لیست"
          onClick={() => view(true)}
        >
          <List />
        </button>
        <button aria-label="بازخوانی کاربران" onClick={update}>
          <RefreshCw />
        </button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          {loading && <small role="status">در حال دریافت کاربران…</small>}
          {list ? (
            <div className="records">
              <table aria-label="کاربران سامانه" aria-busy={loading}>
                <thead>
                  <tr>
                    {["نام و شناسه", "ایمیل", "شهر", "سطح دسترسی"].map(
                      (label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">
                        <div className="accountCell">
                          <Avatar scope="admin" member={m} />
                          <div>
                            {m.name}
                            <small>شناسهٔ {m.id.toLocaleString("fa")}</small>
                          </div>
                        </div>
                      </th>
                      <td data-label="ایمیل">
                        <bdi dir="ltr">{m.email}</bdi>
                      </td>
                      <td data-label="شهر">{m.city || "—"}</td>
                      <td data-label="سطح دسترسی">
                        <span
                          className={
                            m.role === "admin" ? "badge s1" : "badge s3"
                          }
                        >
                          {m.role === "admin" ? "مدیر" : "کاربر"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="memberCards" aria-busy={loading}>
              {data?.items.map((m) => (
                <article key={m.id} className="card">
                  <Avatar scope="admin" member={m} />
                  <div>
                    <h2>{m.name}</h2>
                    <small>شناسهٔ {m.id.toLocaleString("fa")}</small>
                  </div>
                  <span dir="ltr">{m.email}</span>
                  <span>{m.city || "—"}</span>
                  <span
                    className={m.role === "admin" ? "badge s1" : "badge s3"}
                  >
                    {m.role === "admin" ? "مدیر" : "کاربر"}
                  </span>
                </article>
              ))}
            </div>
          )}
          {!loading && !data?.items.length && (
            <p>کاربری با این مشخصات پیدا نشد.</p>
          )}
          <div className="flex items-center justify-center gap-4">
            <button
              disabled={page === 1 || loading}
              onClick={() => move(page - 1)}
            >
              قبلی
            </button>
            <span>
              صفحهٔ {page.toLocaleString("fa")} از{" "}
              {Math.max(1, Math.ceil((data?.total ?? 0) / size)).toLocaleString(
                "fa",
              )}
            </span>
            <button
              disabled={loading || page * size >= (data?.total ?? 0)}
              onClick={() => move(page + 1)}
            >
              بعدی
            </button>
          </div>
        </>
      )}
    </>
  );
}
export default function Directory() {
  return (
    <Session scope="admin">
      {(_, refresh) => <Users refresh={refresh} />}
    </Session>
  );
}
