import { useState } from "react";
import {
  House,
  Compass,
  SquarePlus,
  Bookmark,
  Heart,
  MessageCircle,
  Camera,
  UserRound,
  Search,
  Trash2,
  BadgeCheck,
  ArrowRight,
} from "lucide-react";
import { NativeModal } from "../../shared/ui/NativeModal";
import { NativeModalService } from "../../shared/ui/NativeModalService";
import { CommentThread } from "../../shared/ui/CommentThread";
import { canEdit } from "../../shared/storage";
import { Avatar, Story, CreatePost } from "./Media";
import { people, me, matches } from "./model";
import { useViews, examples, source, type Post } from "./store";
import "./views.css";
import {
  Profile,
  Portrait,
  defaults,
  useIdentity,
  type Shelf,
} from "./Profile";

const tabs = [
  ["خانه", House],
  ["کاوش", Compass],
  ["پست جدید", SquarePlus],
  ["ذخیره‌ها", Bookmark],
  ["پروفایل", UserRound],
] as const;
const num = (n: number) => n.toLocaleString("fa-IR");
export default function Views() {
  const identityStore = useIdentity();
  const self = identityStore.items[0] ?? defaults;
  const [shelf, changeShelf] = useState<Shelf>("posts");
  const { items, storage, save, remove } = useViews();
  const [tab, setTab] = useState(0),
    [profile, person] = useState(me),
    [story, setStory] = useState<number | null>(null),
    [create, compose] = useState(false),
    [search, query] = useState(""),
    [detail, show] = useState(""),
    [thread, talk] = useState(""),
    [following, toggle] = useState(false);
  const posts = [
    ...items
      .filter((p) => p.author === me)
      .sort((a, b) => b.created - a.created),
    ...examples.map((p) => items.find((i) => i.id === p.id) ?? p),
  ];
  const stories = people
    .slice(0, me)
    .map((_, i) => posts.find((p) => p.author === i)!);
  const selected = posts.find((p) => p.id === detail),
    current = posts.find((p) => p.id === thread);
  function patch(p: Post, data: Partial<Post>) {
    save({ ...p, ...data });
  }
  function switchTab(i: number) {
    if (i === 2) {
      compose(true);
      return;
    }
    show("");
    changeShelf("posts");
    person(me);
    setTab(i);
    window.scrollTo(0, 0);
  }
  function visit(i: number) {
    switchTab(4);
    person(i);
  }
  function openStory(n: number | null) {
    if (n !== null) patch(stories[n], { seen: true });
    setStory(n);
  }
  function follow(id: number) {
    const p = stories[id];
    return (
      <button
        className="nvFollow"
        aria-pressed={!!p.follow}
        onClick={() => patch(p, { follow: !p.follow })}
      >
        {p.follow ? "دنبال می‌کنید" : "دنبال کردن"}
      </button>
    );
  }
  function identity(id: number) {
    return (
      <button className="nvPerson" onClick={() => visit(id)}>
        {id === me ? <Portrait photo={self.avatar} /> : <Avatar id={id} />}
        <span>
          {id === me ? self.name : people[id][0]}
          <small dir="ltr">@{id === me ? self.handle : people[id][1]}</small>
        </span>
      </button>
    );
  }
  async function erase(p: Post) {
    if (
      (
        await NativeModalService.open(
          "حذف پست",
          "این پست و نظرات آن از مرورگر حذف شوند؟",
          undefined,
          { okText: "حذف" },
        )
      ).ok
    ) {
      remove(p.id);
      show("");
    }
  }
  function card(p: Post) {
    return (
      <div className="nvCard" key={p.id}>
        <div className="nvBetween">
          {identity(p.author)}
          {p.author === me ? (
            <button aria-label="حذف پست" onClick={() => erase(p)}>
              <Trash2 />
            </button>
          ) : (
            follow(p.author)
          )}
        </div>
        <img
          className="nvPhoto"
          src={source(p)}
          alt={p.caption || "عکس شخصی"}
          loading="lazy"
          onDoubleClick={() => patch(p, { liked: true })}
        />
        <div className="nvActions">
          <button
            aria-label="پسندیدن"
            aria-pressed={!!p.liked}
            onClick={() => patch(p, { liked: !p.liked })}
          >
            <Heart fill={p.liked ? "currentColor" : "none"} />
          </button>
          <button aria-label="دیدگاه‌ها" onClick={() => talk(p.id)}>
            <MessageCircle />
            {num(p.comments.filter((c) => !c.deleted).length)}
          </button>
          <button
            className="ms-auto"
            aria-label="ذخیره پست"
            aria-pressed={!!p.saved}
            onClick={() => patch(p, { saved: !p.saved })}
          >
            <Bookmark fill={p.saved ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="nvCaption">
          <strong>{num(p.likes + Number(!!p.liked))} پسند</strong>
          <p>
            <strong dir="ltr">
              {p.author === me ? self.handle : people[p.author][1]}
            </strong>{" "}
            {p.caption}
          </p>
          <div className="flex justify-between items-center">
            <button onClick={() => talk(p.id)}>نوشتن دیدگاه…</button>
            <time>{new Date(p.created).toLocaleDateString("fa-IR")}</time>
          </div>
        </div>
      </div>
    );
  }
  const grid = posts.filter((p) =>
    tab === 3
      ? p.saved
      : tab === 4
        ? profile !== me || shelf === "posts"
          ? p.author === profile
          : shelf === "saved"
            ? p.saved
            : p.liked
        : matches(
            p.author,
            p.author === me
              ? self.name + " " + self.handle + " " + p.caption
              : p.caption,
            search,
          ),
  );
  const feed = posts.filter(
    (p) => !following || p.author === me || stories[p.author].follow,
  );
  if (!canEdit(storage.phase))
    return (
      <div role="status">
        {storage.phase === "loading" ? (
          "در حال بارگذاری…"
        ) : (
          <button onClick={storage.retry}>
            خطای خواندن نماها · تلاش دوباره
          </button>
        )}
      </div>
    );
  return (
    <div className="nv" dir="rtl">
      <div className="nvTop">
        <h1>
          <Camera />
          نماها
        </h1>
        <div className="nvTabs">
          {tabs.map(([title, Icon], i) => (
            <button
              key={title}
              aria-label={title}
              aria-pressed={tab === i}
              onClick={() => switchTab(i)}
            >
              <Icon />
              <span>{title}</span>
            </button>
          ))}
        </div>
      </div>
      {!["ready", "saving", "loading"].includes(
        identityStore.storage.phase,
      ) && (
        <button role="alert" onClick={identityStore.storage.retry}>
          خطای ذخیره‌سازی پروفایل · تلاش دوباره
        </button>
      )}
      {storage.phase === "unsaved" && (
        <button role="alert" onClick={storage.retry}>
          ذخیره نشد · تلاش دوباره
        </button>
      )}
      <div className="nvLayout">
        <div className="min-w-0">
          {selected ? (
            <>
              <button onClick={() => show("")}>
                <ArrowRight />
                بازگشت
              </button>
              {card(selected)}
            </>
          ) : tab === 0 ? (
            <>
              <div className="nvStories">
                <button onClick={() => compose(true)}>
                  <span>
                    <SquarePlus />
                  </span>
                  پست جدید
                </button>
                {stories.map((p, i) => (
                  <button
                    key={p.id}
                    className={p.seen ? "seen" : ""}
                    onClick={() => openStory(i)}
                  >
                    <span>
                      <Avatar id={i} />
                    </span>
                    {people[i][0].split(" ")[0]}
                  </button>
                ))}
              </div>
              <div className="nvFilters">
                <button aria-pressed={!following} onClick={() => toggle(false)}>
                  برای شما
                </button>
                <button aria-pressed={following} onClick={() => toggle(true)}>
                  دنبال‌شده‌ها
                </button>
              </div>
              {feed.map(card)}
              {!feed.length && <p>از بخش کاوش یک عکاس را دنبال کنید.</p>}
            </>
          ) : (
            <>
              {tab === 1 ? (
                <label className="nvSearch">
                  <Search />
                  <input
                    type="search"
                    placeholder="جستجوی نام، متن یا هشتگ"
                    value={search}
                    onChange={(e) => query(e.target.value)}
                  />
                </label>
              ) : tab === 4 ? (
                <Profile
                  key={profile}
                  profile={profile}
                  self={self}
                  posts={posts}
                  stories={stories}
                  visit={visit}
                  play={openStory}
                  shelf={shelf}
                  change={changeShelf}
                  action={
                    profile === me ? (
                      <button
                        className="nvPrimary"
                        onClick={() => compose(true)}
                      >
                        پست جدید
                      </button>
                    ) : (
                      follow(profile)
                    )
                  }
                />
              ) : (
                <h2>پست‌های ذخیره‌شده</h2>
              )}
              <div className="nvGrid">
                {grid.map((p) => (
                  <button key={p.id} onClick={() => show(p.id)}>
                    <img
                      loading="lazy"
                      src={source(p)}
                      alt={p.caption || "پست من"}
                    />
                    <span>
                      <Heart />
                      {num(p.likes + Number(!!p.liked))}
                    </span>
                  </button>
                ))}
              </div>
              {!grid.length && (
                <p>
                  {tab === 3
                    ? "با نشانک زیر عکس، پست را اینجا ذخیره کنید."
                    : tab === 4
                      ? shelf === "saved"
                        ? "هنوز پستی ذخیره نکرده‌اید."
                        : shelf === "likes"
                          ? "هنوز پستی را نپسندیده‌اید."
                          : "اولین عکس خود را ثبت کنید."
                      : "نتیجه‌ای پیدا نشد."}
                </p>
              )}
            </>
          )}
        </div>
        <div className="nvSide">
          <div className="nvBetween">
            {identity(me)}
            <BadgeCheck />
          </div>
          <h2>پیشنهاد برای شما</h2>
          {stories.map((p, i) => (
            <div className="nvBetween" key={p.id}>
              {identity(i)}
              {follow(i)}
            </div>
          ))}
          <p>
            حساب‌ها و تعامل‌های اولیه نمونه‌اند. عکس‌ها و تغییرات شما فقط در این
            مرورگر ذخیره می‌شوند.
          </p>
        </div>
      </div>
      {story !== null && (
        <Story key={story} posts={stories} index={story} go={openStory} />
      )}
      {create && (
        <CreatePost
          close={() => compose(false)}
          publish={(p) => {
            save(p);
            compose(false);
            toggle(false);
            switchTab(0);
          }}
        />
      )}
      {current && (
        <NativeModal title="دیدگاه‌های پست" size="lg" close={() => talk("")}>
          <CommentThread
            items={current.comments}
            onPost={(body, parent) =>
              patch(current, {
                comments: [
                  ...current.comments,
                  {
                    id: crypto.randomUUID(),
                    body,
                    parent,
                    mine: true,
                    author: self.name,
                    likes: 0,
                    created: Date.now(),
                  },
                ],
              })
            }
            onEdit={(c, body) =>
              patch(current, {
                comments: current.comments.map((i) =>
                  i.id === c.id ? { ...i, body, edited: true } : i,
                ),
              })
            }
            onLike={(c) =>
              patch(current, {
                comments: current.comments.map((i) =>
                  i.id === c.id ? { ...i, liked: !i.liked } : i,
                ),
              })
            }
            onDelete={async (c) => {
              if (
                (
                  await NativeModalService.open(
                    "حذف دیدگاه",
                    "متن این دیدگاه حذف شود؟",
                  )
                ).ok
              )
                patch(current, {
                  comments: current.comments.map((i) =>
                    i.id === c.id ? { ...i, body: "", deleted: true } : i,
                  ),
                });
            }}
          />
        </NativeModal>
      )}
    </div>
  );
}
