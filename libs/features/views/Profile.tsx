import { useState, type ReactNode } from "react";
import {
  Pencil,
  Plus,
  Grid3X3,
  Heart,
  Bookmark,
  Camera,
  MapPin,
  UserRound,
  Users,
} from "lucide-react";
import { z } from "zod";
import { canEdit, collection } from "../../shared/storage";
import { NativeModal } from "../../shared/ui/NativeModal";
import { Avatar } from "./Media";
import { path, readPhoto, type Post } from "./store";
import { me, people, pictures } from "./model";
import { handleError, normalizeHandle } from "./profileModel";
import "./profile.css";

const shape = z.object({
  id: z.string(),
  name: z.string().min(1).max(40),
  handle: z.string().max(30),
  bio: z.string().max(160),
  city: z.string().max(40),
  avatar: z.string(),
  cover: z
    .int()
    .min(0)
    .max(pictures.length - 1),
});
export type Identity = z.infer<typeof shape>;
export const useIdentity = collection<Identity>("roozin-views-profile", shape);
export const defaults: Identity = {
  id: "me",
  name: "شما",
  handle: "my.views",
  bio: "",
  city: "",
  avatar: "",
  cover: 2,
};
const cover = (i: number) => path + pictures[i] + ".webp";
const bios = [
  "ثبت لحظه‌های آرام در دل طبیعت",
  "عکاسی خیابانی و روایت زندگی روزمره",
  "گل‌ها و فصل‌ها از دریچهٔ دوربین من",
  "رد نور در معماری و شهر",
  "سفر، دریا و کشف مسیرهای تازه",
  "تماشای حیات وحش با دوربین",
];
export function Portrait({ photo }: { photo: string }) {
  return photo ? (
    <img alt="" className="nvAvatar" src={photo} />
  ) : (
    <span className="nvSelf">
      <UserRound />
    </span>
  );
}
function EditProfile({ value, close }: { value: Identity; close: () => void }) {
  const [draft, set] = useState(value);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const { save, storage } = useIdentity();
  const invalid = handleError(draft.handle);
  return (
    <NativeModal title="ویرایش پروفایل" close={close}>
      <form
        className="profileEditor"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.name.trim() || invalid || busy || !canEdit(storage.phase))
            return;
          save({
            ...draft,
            name: draft.name.trim(),
            handle: normalizeHandle(draft.handle),
            bio: draft.bio.trim(),
            city: draft.city.trim(),
          });
          close();
        }}
      >
        <div className="profilePhotoEdit">
          <Portrait photo={draft.avatar} />
          <label>
            <Camera />
            انتخاب عکس
            <input
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                wait(true);
                fail("");
                try {
                  const avatar = await readPhoto(file);
                  set((d) => ({ ...d, avatar }));
                } catch {
                  fail("عکس معتبر تا ۱۰ مگابایت انتخاب کنید.");
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          {draft.avatar && (
            <button
              type="button"
              disabled={busy}
              onClick={() => set({ ...draft, avatar: "" })}
            >
              حذف عکس
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <fieldset>
          <legend>تصویر کاور</legend>
          <div className="profileCovers">
            {pictures.map((p, i) => (
              <button
                type="button"
                key={p}
                aria-label={"کاور " + (i + 1).toLocaleString("fa")}
                aria-pressed={draft.cover === i}
                onClick={() => set({ ...draft, cover: i })}
              >
                <img alt="" src={cover(i)} />
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          نام نمایشی
          <input
            required
            maxLength={40}
            value={draft.name}
            onChange={(e) => set({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          نام کاربری
          <input
            dir="ltr"
            maxLength={31}
            value={draft.handle}
            aria-invalid={!!invalid}
            onChange={(e) => set({ ...draft, handle: e.target.value })}
          />
        </label>
        {invalid && <p role="alert">{invalid}</p>}
        <label>
          شهر
          <input
            maxLength={40}
            value={draft.city}
            onChange={(e) => set({ ...draft, city: e.target.value })}
          />
        </label>
        <label>
          دربارهٔ من · {draft.bio.length.toLocaleString("fa")} از ۱۶۰
          <textarea
            maxLength={160}
            rows={3}
            value={draft.bio}
            onChange={(e) => set({ ...draft, bio: e.target.value })}
          />
        </label>
        <button
          className="nvPrimary"
          disabled={
            busy || !!invalid || !draft.name.trim() || !canEdit(storage.phase)
          }
        >
          ذخیرهٔ تغییرات
        </button>
      </form>
    </NativeModal>
  );
}
export type Shelf = "posts" | "saved" | "likes";
const tabs = [
  ["posts", "پست‌ها", Grid3X3],
  ["saved", "ذخیره‌ها", Bookmark],
  ["likes", "پسندیده‌ها", Heart],
] as const;
type Props = {
  profile: number;
  self: Identity;
  posts: Post[];
  stories: Post[];
  action: ReactNode;
  visit: (i: number) => void;
  play: (i: number) => void;
  shelf: Shelf;
  change: (s: Shelf) => void;
};
export function Profile({
  profile,
  self,
  posts,
  stories,
  action,
  visit,
  play,
  shelf,
  change,
}: Props) {
  const [editing, edit] = useState(false),
    [list, show] = useState(false);
  const own = profile === me;
  const { storage } = useIdentity();
  const mine = posts.filter((p) => p.author === profile);
  const followed = stories.filter((p) => p.follow);
  const stats = [
    [mine.length, "پست"],
    [mine.reduce((sum, p) => sum + p.likes + Number(!!p.liked), 0), "پسند"],
    [
      mine.reduce(
        (sum, p) => sum + p.comments.filter((c) => !c.deleted).length,
        0,
      ),
      "دیدگاه",
    ],
  ] as const;
  return (
    <>
      <div className="vpCard">
        <div
          className="vpCover"
          style={{
            backgroundImage:
              "linear-gradient(0deg,#10112866,transparent),url(" +
              cover(own ? self.cover : profile) +
              ")",
          }}
        >
          <span dir="ltr">@{own ? self.handle : people[profile][1]}</span>
        </div>
        <div className="vpHead">
          <button
            className="vpAvatar"
            disabled={own && !canEdit(storage.phase)}
            aria-label={own ? "تغییر عکس پروفایل" : "تماشای استوری"}
            onClick={() => (own ? edit(true) : play(profile))}
          >
            {own ? <Portrait photo={self.avatar} /> : <Avatar id={profile} />}
          </button>
          <div className="vpActions">
            {own && (
              <button
                disabled={!canEdit(storage.phase)}
                onClick={() => edit(true)}
              >
                <Pencil />
                ویرایش پروفایل
              </button>
            )}
            {action}
          </div>
        </div>
        <div className="vpText">
          <h2>{own ? self.name : people[profile][0]}</h2>
          {own && self.city && (
            <span>
              <MapPin />
              {self.city}
            </span>
          )}
          <p>
            {own
              ? self.bio || "با افزودن یک معرفی کوتاه، پروفایلت را شخصی کن."
              : bios[profile]}
          </p>
        </div>
        <div className="vpStats">
          {stats.map(([value, label]) => (
            <div key={label}>
              <strong>{value.toLocaleString("fa")}</strong>
              {label}
            </div>
          ))}
          {own && (
            <button onClick={() => show(true)}>
              <strong>{followed.length.toLocaleString("fa")}</strong>دنبال‌شده
            </button>
          )}
        </div>
      </div>
      {own && (
        <div className="vpShelves">
          {tabs.map(([s, label, Icon]) => (
            <button
              key={s}
              onClick={() => change(s)}
              aria-pressed={s === shelf}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
      )}
      {editing && <EditProfile value={self} close={() => edit(false)} />}
      {list && (
        <NativeModal title="دنبال‌شده‌ها" close={() => show(false)}>
          {followed.length ? (
            followed.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  show(false);
                  visit(p.author);
                }}
              >
                <Avatar id={p.author} />
                {people[p.author][0]}
              </button>
            ))
          ) : (
            <p>هنوز کسی را دنبال نکرده‌اید.</p>
          )}
        </NativeModal>
      )}
    </>
  );
}
