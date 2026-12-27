import { useState } from "react";
import { Check, Trash2, MapPin } from "lucide-react";
import { Session, Avatar } from "../../ui/Session";
import { ImageUploader } from "../../ui/ImageUploader";
import {
  memberApi,
  apiError,
  signalChange,
  useMember,
  type Member,
  HttpError,
} from "../../data/profiles";
function Details({ user, refresh }: { user: Member; refresh: () => void }) {
  const change = useMember((s) => s.change);
  const [busy, set] = useState(false),
    [error, warn] = useState(""),
    [note, report] = useState(""),
    [confirm, ask] = useState(false);
  const [editing, edit] = useState<{
    name: string;
    city: string;
    version: number;
  }>();
  async function update(
    ...[action, blob]: ["upload", Blob] | ["delete"] | ["save"]
  ) {
    set(true);
    warn("");
    report("");
    try {
      let result: Member;
      if (action === "upload")
        result = await memberApi.upload(user.version, blob);
      else if (action === "delete")
        result = await memberApi.remove(user.version);
      else {
        if (!editing) return;
        result = await memberApi.save(editing);
      }
      change(result);
      signalChange();
      ask(false);
      edit(undefined);
      report(
        action === "delete"
          ? "تصویر حذف شد."
          : action === "save"
            ? "اطلاعات ذخیره شد."
            : "تصویر جدید از سرور دریافت شد.",
      );
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) refresh();
      warn(apiError(e).message);
      if (blob) throw e;
    } finally {
      set(false);
    }
  }
  return (
    <>
      <div className="identity card">
        <Avatar scope="customer" member={user} />
        <div className="grid gap-2 min-w-0">
          <span className="memberTag">حساب کاربری</span>
          <h1>{user.name}</h1>
          <p dir="ltr">{user.email}</p>
          <span className="flex items-center gap-1">
            <MapPin />
            {user.city || "بدون شهر"}
          </span>
        </div>
        {!editing && (
          <div className="grid gap-2">
            <ImageUploader onUpload={(blob) => update("upload", blob)} />
            {user.hasAvatar && (
              <button
                disabled={busy}
                onClick={() => (confirm ? void update("delete") : ask(true))}
              >
                <Trash2 />
                {confirm ? "تأیید حذف" : "حذف تصویر"}
              </button>
            )}
            {confirm && <button onClick={() => ask(false)}>انصراف</button>}
          </div>
        )}
      </div>
      {error && (
        <p role="alert">
          {error}
          <button
            onClick={() => {
              edit(undefined);
              warn("");
              refresh();
            }}
          >
            بازخوانی پروفایل
          </button>
        </p>
      )}
      {note && (
        <p role="status" className="text-teal-700">
          {note}
        </p>
      )}
      <form
        className="card grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void update("save");
        }}
      >
        <h2>اطلاعات فردی</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <label>
            نام و نام خانوادگی
            <input
              disabled={!editing || busy}
              minLength={2}
              maxLength={70}
              required
              value={editing?.name ?? user.name}
              onChange={(e) =>
                editing && edit({ ...editing, name: e.target.value })
              }
            />
          </label>
          <label>
            شهر
            <input
              disabled={!editing || busy}
              maxLength={60}
              value={editing?.city ?? user.city}
              onChange={(e) =>
                editing && edit({ ...editing, city: e.target.value })
              }
            />
          </label>
        </div>
        <div className="flex gap-3">
          {editing ? (
            <>
              <button disabled={busy} className="primary">
                <Check />
                ذخیره تغییرات
              </button>
              <button type="button" onClick={() => edit(undefined)}>
                انصراف
              </button>
            </>
          ) : (
            <button
              type="button"
              key="edit"
              disabled={busy}
              onClick={() => {
                report("");
                edit({
                  name: user.name,
                  city: user.city,
                  version: user.version,
                });
              }}
            >
              ویرایش اطلاعات
            </button>
          )}
        </div>
      </form>
      <p className="text-sm">
        تصویر ورودی تا ۱۰ مگابایت است. فقط نسخهٔ برش‌خورده پس از تأیید شما روی
        سرور ذخیره می‌شود.
      </p>
    </>
  );
}
export default function Profile() {
  return (
    <Session scope="customer">
      {(user, refresh) => <Details user={user} refresh={refresh} />}
    </Session>
  );
}
