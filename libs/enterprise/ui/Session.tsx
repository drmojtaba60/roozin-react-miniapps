import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { ShieldCheck, LogOut } from "lucide-react";
import {
  memberApi,
  apiError,
  HttpError,
  useMember,
  useRefresh,
  signalChange,
  type Scope,
  type Login,
  type Member,
  api,
} from "../data/profiles";
import "./members.css";
export function Avatar({ member: m, scope }: { member: Member; scope: Scope }) {
  const [failed, set] = useState("");
  const url = api + scope + "/avatars/" + m.id + "?v=" + m.version;
  return m.hasAvatar && failed !== url ? (
    <img
      className="memberPic"
      src={url}
      alt={"تصویر " + m.name}
      onError={() => set(url)}
    />
  ) : (
    <span
      aria-label={m.hasAvatar ? "تصویر بارگذاری نشد" : m.name}
      className={"memberPic tone" + (m.id % 4)}
    >
      {m.name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0])
        .join("")}
    </span>
  );
}
export function Session({
  scope,
  children,
}: {
  scope: Scope;
  children: (m: Member, refresh: () => void) => ReactNode;
}) {
  const { member, change } = useMember();
  const [busy, set] = useState(true),
    [error, warn] = useState(""),
    [demo, allow] = useState(false);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const seq = ++generation.current;
    try {
      const user = await memberApi.me(scope);
      if (seq === generation.current) {
        change(user);
        warn("");
      }
    } catch (e) {
      if (seq !== generation.current) return;
      if (e instanceof HttpError && e.status === 401) {
        change(undefined);
        const health = await memberApi.health().catch(() => null);
        if (seq === generation.current) allow(!!health?.demo);
      } else warn(apiError(e).message);
    } finally {
      if (seq === generation.current) set(false);
    }
  }, [scope, change]);
  useEffect(() => {
    void refresh();
    return () => {
      generation.current++;
    };
  }, [refresh]);
  useRefresh(refresh);
  async function login(details: Login) {
    generation.current++;
    set(true);
    warn("");
    try {
      change(await memberApi.login(scope, details));
      signalChange();
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      set(false);
    }
  }
  async function logout() {
    generation.current++;
    try {
      await memberApi.logout(scope);
      change(undefined);
      signalChange();
      await refresh();
    } catch (e) {
      warn(apiError(e).message);
    }
  }
  return (
    <div className="members grid gap-4">
      {error && (
        <div role="alert">
          {error}
          <button onClick={refresh}>تلاش دوباره</button>
        </div>
      )}
      {member?.role === scope ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="flex gap-2 items-center">
              <ShieldCheck />
              {member.name}
            </span>
            <button onClick={logout}>
              <LogOut />
              خروج از حساب
            </button>
          </div>
          {children(member, refresh)}
        </>
      ) : busy ? (
        <p>در حال بررسی حساب…</p>
      ) : (
        <form
          className="card memberLogin grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const email = form.get("email"),
              password = form.get("password");
            if (typeof email === "string" && typeof password === "string")
              void login({ email, password });
          }}
        >
          <ShieldCheck />
          <h2>
            {scope === "admin" ? "ورود مدیر کاربران" : "ورود به پروفایل من"}
          </h2>
          {demo && (
            <button
              type="button"
              className="primary"
              onClick={() => login({ demo: true })}
            >
              {scope === "admin" ? "ورود با مدیر نمونه" : "ورود با کاربر نمونه"}
            </button>
          )}
          {demo ? (
            <p>محیط توسعهٔ محلی · فقط از اطلاعات آزمایشی استفاده کنید.</p>
          ) : (
            <>
              <label>
                ایمیل
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                رمز عبور
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="primary">ورود</button>
            </>
          )}
        </form>
      )}
    </div>
  );
}
