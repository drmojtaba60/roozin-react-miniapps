import { useEffect, useRef, useState } from "react";
import { memberApi } from "../../data/memberApi";
import { apiError } from "../../data/http";
import {
  labels,
  levels,
  stages,
  type Stage,
  type Command,
  type Project,
  type Task,
  type Work,
} from "../../data/team";
export type Mode =
  | { kind: "create" }
  | { kind: "settings" | "people"; project: Project }
  | { kind: "task"; project: Project; task?: Task; stage?: Stage };
export function Dialog({
  mode,
  actor,
  admin,
  boards,
  busy,
  close,
  save,
}: {
  mode: Mode;
  actor: number;
  admin: boolean;
  boards: Project[];
  busy: boolean;
  close: () => void;
  save: (cmd: Command | { action: "create"; name: string }) => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const p = mode.kind === "create" ? undefined : mode.project,
    t = mode.kind === "task" ? mode.task : undefined;
  const [error, warn] = useState(""),
    [query, search] = useState(""),
    [people, set] = useState<Project["members"]>([]),
    [dest, to] = useState(0);
  const [work, write] = useState<Work>(
    t?.data ?? {
      title: "",
      description: "",
      priority: "normal",
      assignee: null,
      due: null,
      stage: mode.kind === "task" ? (mode.stage ?? "todo") : "todo",
    },
  );
  const destination = boards.find((b) => b.id === dest);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!admin || mode.kind !== "people" || !p?.manage) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await memberApi.users(
          { q: query, page: 1, size: 20 },
          ctrl.signal,
        );
        if (!ctrl.signal.aborted)
          set(
            result.items.filter((x) => !p.members.some((m) => x.id === m.id)),
          );
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      }
    }, 250);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [query, mode, admin, p]);
  async function send(cmd: Parameters<typeof save>[0], message?: string) {
    if (busy || (message && !window.confirm(message))) return;
    warn("");
    try {
      await save(cmd);
    } catch (e) {
      const failure = apiError(e);
      warn(
        failure.message +
          (failure.status === 409
            ? " پنجره را ببندید و دوباره تلاش کنید."
            : ""),
      );
    }
  }
  return (
    <dialog
      ref={ref}
      className="teamDialog"
      aria-labelledby="teamTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="teamLine">
        <h2 id="teamTitle">
          {
            {
              create: "پروژه جدید",
              settings: "تنظیمات پروژه",
              people: "اعضای پروژه",
              task: t ? "جزئیات تسک" : "تسک جدید",
            }[mode.kind]
          }
        </h2>
        <button disabled={busy} onClick={close}>
          بستن
        </button>
      </div>
      <fieldset disabled={busy}>
        {(mode.kind === "settings" || mode.kind === "create") && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send({
                action: p ? "rename" : "create",
                name: String(new FormData(e.currentTarget).get("name")),
              });
            }}
          >
            <label>
              نام پروژه
              <input
                required
                maxLength={100}
                defaultValue={p?.name}
                name="name"
              />
            </label>
            <button className="primary">ذخیره پروژه</button>
            {p && (
              <button
                type="button"
                className="danger"
                onClick={() =>
                  send({ action: "delete" }, "پروژه و همه تسک‌های آن حذف شوند؟")
                }
              >
                حذف پروژه
              </button>
            )}
          </form>
        )}
        {mode.kind === "people" && p && (
          <>
            {p.members.map((m) => (
              <div className="teamLine" key={m.id}>
                <span>
                  {m.name} · #{m.id} {actor === m.id && " (شما)"}{" "}
                  {m.id === p.owner && " · مالک"}
                </span>
                {p.manage && m.id !== p.owner && (
                  <button
                    className="danger"
                    onClick={() =>
                      send(
                        { action: "exclude", member: m.id },
                        "عضو از پروژه خارج شود؟",
                      )
                    }
                  >
                    حذف
                  </button>
                )}
              </div>
            ))}
            {p.manage && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send({
                    action: "invite",
                    email: String(
                      new FormData(e.currentTarget).get("email"),
                    ).trim(),
                  });
                }}
              >
                <label>
                  ایمیل کاربر سامانه
                  <input required type="email" name="email" dir="ltr" />
                </label>
                <button className="primary">افزودن عضو</button>
              </form>
            )}
            {admin && (
              <>
                <label>
                  جست‌وجوی کاربر
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                      set([]);
                      search(e.target.value);
                    }}
                  />
                </label>
                {people.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => send({ action: "invite", member: m.id })}
                  >
                    ＋ {m.name} · #{m.id}
                  </button>
                ))}
              </>
            )}
          </>
        )}
        {mode.kind === "task" && p && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (p.manage)
                  void send({ action: "save", input: work, taskId: t?.id });
              }}
            >
              <fieldset disabled={!p.manage}>
                <label>
                  عنوان تسک
                  <input
                    maxLength={100}
                    required
                    value={work.title}
                    onChange={(e) => write({ ...work, title: e.target.value })}
                  />
                </label>
                <label>
                  توضیحات
                  <textarea
                    maxLength={1500}
                    rows={3}
                    value={work.description}
                    onChange={(e) =>
                      write({ ...work, description: e.target.value })
                    }
                  />
                </label>
                <label>
                  مسئول از اعضای پروژه
                  <select
                    value={work.assignee ?? ""}
                    onChange={(e) =>
                      write({ ...work, assignee: +e.target.value || null })
                    }
                  >
                    <option value="">بدون مسئول</option>
                    {p.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · #{m.id}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="teamLine">
                  <label>
                    اولویت
                    <select
                      value={work.priority}
                      onChange={(e) =>
                        write({
                          ...work,
                          priority: e.target.value as Work["priority"],
                        })
                      }
                    >
                      {Object.entries(levels).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    مرحله
                    <select
                      value={work.stage}
                      onChange={(e) =>
                        write({ ...work, stage: e.target.value as Stage })
                      }
                    >
                      {stages.map((s) => (
                        <option key={s} value={s}>
                          {labels[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  مهلت (میلادی)
                  <input
                    type="date"
                    value={work.due ?? ""}
                    onChange={(e) =>
                      write({ ...work, due: e.target.value || null })
                    }
                  />
                </label>
              </fieldset>
              {p.manage && <button className="primary">ذخیره تسک</button>}
            </form>
            {p.manage && t && (
              <>
                <label>
                  انتقال نسخهٔ ذخیره‌شده به پروژه دیگر
                  <select value={dest} onChange={(e) => to(+e.target.value)}>
                    <option value={0}>انتخاب مقصد</option>
                    {boards
                      .filter((b) => b.manage && b.id !== p.id)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </label>
                {destination && (
                  <button
                    onClick={() =>
                      send(
                        {
                          action: "transfer",
                          taskId: t.id,
                          destination: dest,
                          destinationVersion: destination.version,
                        },
                        "تسک با مشخصات قبلی منتقل شود؟",
                      )
                    }
                  >
                    انتقال تسک
                  </button>
                )}
                <button
                  className="danger"
                  onClick={() =>
                    send({ action: "remove", taskId: t.id }, "تسک حذف شود؟")
                  }
                >
                  حذف تسک
                </button>
              </>
            )}
          </>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
