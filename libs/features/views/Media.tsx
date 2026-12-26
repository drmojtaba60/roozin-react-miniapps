import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  UserRound,
  ImagePlus,
} from "lucide-react";
import { NativeModal } from "../../shared/ui/NativeModal";
import { people, me, step } from "./model";
import { path, source, readPhoto, type Post } from "./store";
export function Avatar({ id }: { id: number }) {
  return id === me ? (
    <span className="nvSelf">
      <UserRound />
    </span>
  ) : (
    <img
      className="nvAvatar"
      alt=""
      src={path + "avatar" + people[id][2] + ".jpg"}
    />
  );
}
export function Story({
  posts,
  index,
  go,
}: {
  posts: Post[];
  index: number;
  go: (n: number | null) => void;
}) {
  const [paused, pause] = useState(false);
  const [progress, tick] = useState(0);
  const post = posts[index];
  function advance(delta: number) {
    go(step(index, delta, posts.length));
  }
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      if (!document.hidden) tick((p) => Math.min(100, p + 1));
    }, 70);
    return () => clearInterval(timer);
  }, [paused]);
  useEffect(() => {
    if (progress === 100) go(step(index, 1, posts.length));
  }, [progress, index, posts.length, go]);
  return (
    <NativeModal
      title={people[post.author][0]}
      close={() => go(null)}
      size="sm"
    >
      <div
        className="nvStory"
        style={{ backgroundImage: "url(" + source(post) + ")" }}
      >
        <progress max="100" value={progress} aria-label="زمان استوری" />
        <button
          aria-label={paused ? "پخش" : "مکث"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <div>
          <button
            aria-label="استوری قبلی"
            disabled={index === 0}
            onClick={() => advance(-1)}
          >
            <ChevronRight />
          </button>
          <button aria-label="استوری بعدی" onClick={() => advance(1)}>
            <ChevronLeft />
          </button>
        </div>
        <span>{post.caption}</span>
      </div>
    </NativeModal>
  );
}
export function CreatePost({
  close,
  publish,
}: {
  close: () => void;
  publish: (p: Post) => void;
}) {
  const [caption, type] = useState("");
  const [image, set] = useState("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  return (
    <NativeModal title="پست جدید" close={close}>
      <div className="grid gap-4">
        <label className="nvUpload">
          {image ? <img alt="پیش‌نمایش" src={image} /> : <ImagePlus />}انتخاب
          عکس از دستگاه
          <input
            type="file"
            disabled={busy}
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              wait(true);
              fail(false);
              set("");
              try {
                set(await readPhoto(f));
              } catch {
                fail(true);
              } finally {
                wait(false);
              }
            }}
          />
        </label>
        {error && (
          <p role="alert">یک عکس JPG، PNG یا WebP تا ۱۰ مگابایت انتخاب کنید.</p>
        )}
        <textarea
          aria-label="متن پست"
          className="rounded-xl p-3"
          placeholder="داستان این عکس را بنویسید…"
          maxLength={1200}
          value={caption}
          onChange={(e) => type(e.target.value)}
        />
        <button
          className="nvPrimary"
          disabled={!image || busy}
          onClick={() =>
            publish({
              id: crypto.randomUUID(),
              caption: caption.trim(),
              image,
              author: me,
              likes: 0,
              created: Date.now(),
              comments: [],
            })
          }
        >
          ثبت در این مرورگر
        </button>
      </div>
    </NativeModal>
  );
}
