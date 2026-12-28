import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Users,
  Kanban,
  List,
  CalendarDays,
  Settings2,
  GripVertical,
  RefreshCw,
  FolderKanban,
  Search,
} from "lucide-react";
import { Session } from "../../ui/Session";
import {
  signalChange,
  useRefresh,
  apiError,
  type Scope,
} from "../../data/profiles";
import {
  labels,
  levels,
  teamApi,
  visible,
  stages,
  mayMove,
  type Stage,
  type Task,
  type Project,
  type Command,
} from "../../data/team";
import { MemberRail } from "./MemberRail";
import { Dialog, type Mode } from "./Dialog";
import "./team.css";
const fa = (n: number) => n.toLocaleString("fa");
function dueDate(day: string) {
  return new Date(day + "T12:00:00").toLocaleDateString("fa-IR", {
    month: "short",
    day: "numeric",
  });
}
export default function Team({
  scope,
  mobile,
}: {
  scope: Scope;
  mobile: boolean;
}) {
  return (
    <Session scope={scope}>
      {(user, refresh) => (
        <Boards
          key={user.id}
          actor={user.id}
          scope={scope}
          mobile={mobile}
          refresh={refresh}
        />
      )}
    </Session>
  );
}
function Boards({
  actor,
  scope,
  mobile,
  refresh,
}: {
  actor: number;
  scope: Scope;
  mobile: boolean;
  refresh: () => void;
}) {
  const [projects, set] = useState<Project[]>([]),
    [selected, select] = useState<number>(),
    [error, warn] = useState(""),
    [note, notify] = useState(""),
    [loading, wait] = useState(true),
    [busy, lock] = useState(false),
    [revision, rev] = useState(0);
  const [mode, open] = useState<Mode>(),
    [mine, only] = useState(mobile),
    [list, layout] = useState(mobile),
    [query, search] = useState("");
  const [drag, pick] = useState<Task>(),
    [over, target] = useState("");
  const reload = useCallback(() => rev((i) => i + 1), []);
  useRefresh(reload);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      wait(true);
      try {
        const all = await teamApi(scope).list(ctrl.signal);
        if (!ctrl.signal.aborted) {
          set(all);
          warn("");
        }
      } catch (e) {
        if (!ctrl.signal.aborted) {
          const failure = apiError(e);
          warn(failure.message);
          if (failure.status === 401) {
            set([]);
            refresh();
          }
        }
      } finally {
        if (!ctrl.signal.aborted) wait(false);
      }
    }
    void load();
    return () => ctrl.abort();
  }, [scope, revision, refresh]);
  const p = projects.find((b) => b.id === selected) ?? projects[0];
  function choose(id?: number) {
    select(id);
    search("");
    only(mobile);
    notify("");
    open(undefined);
  }
  async function change(
    command: Command | { action: "create"; name: string },
    snapshot = p,
  ) {
    if (busy) return;
    lock(true);
    warn("");
    notify("");
    try {
      const api = teamApi(scope);
      if (command.action === "create") {
        choose(await api.create(command.name));
        only(false);
      } else {
        await api.apply(snapshot, command);
        if (command.action === "delete") choose();
        if (command.action === "save") {
          search("");
          only(false);
        }
        if (command.action === "transfer") {
          choose(command.destination);
          only(false);
        }
      }
      open(undefined);
      notify("تغییرات ذخیره شد.");
      reload();
      signalChange();
    } catch (e) {
      const failure = apiError(e);
      if (failure.status === 401) refresh();
      if (failure.status === 409) reload();
      if (mode) throw failure;
      warn(failure.message);
    } finally {
      lock(false);
    }
  }
  function move(task: Task, stage: Stage, before?: string) {
    if (task.id !== before && mayMove(p, task, actor))
      void change({ action: "move", taskId: task.id, stage, before });
  }
  function reset() {
    pick(undefined);
    target("");
  }
  function drop(stage: Stage, before?: string) {
    const key = before ?? stage;
    return {
      onDragOver: (e: React.DragEvent) => {
        if (!drag) return;
        e.stopPropagation();
        if (drag.id === before) {
          target("");
          return;
        }
        e.preventDefault();
        target(key);
        e.dataTransfer.dropEffect = "move";
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (drag) move(drag, stage, before);
        reset();
      },
    };
  }
  const tasks = p ? visible(p.tasks, mine, actor, query) : [];
  const completed = p?.tasks.filter((t) => t.data.stage === "done").length ?? 0;
  const percent = p?.tasks.length
    ? Math.round((completed * 100) / p.tasks.length)
    : 0;
  return (
    <div className="teamSpace">
      <div className="teamHeader">
        <FolderKanban />
        <div>
          <h1>{scope === "admin" ? "مدیریت پروژه‌ها" : "فضای کار تیم"}</h1>
          <p>
            {fa(projects.length)} پروژه ·{" "}
            {fa(
              projects
                .flatMap((b) => b.tasks)
                .filter(
                  (t) => t.data.assignee === actor && t.data.stage !== "done",
                ).length,
            )}{" "}
            کار باز برای من
          </p>
        </div>
        <button onClick={() => open({ kind: "create" })}>
          <Plus />
          پروژه جدید
        </button>
      </div>
      {error && (
        <div role="alert">
          {error} <button onClick={reload}>تازه‌سازی</button>
        </div>
      )}
      {note && <p role="status">{note}</p>}
      {!p ? (
        <div className="card">
          {loading
            ? "دریافت پروژه‌ها…"
            : "پروژه‌ای ندارید. یک پروژه بسازید یا از مالک پروژه بخواهید شما را به تیم اضافه کند."}
        </div>
      ) : (
        <>
          <section className="teamPanel">
            <div className="teamLine">
              <select
                aria-label="انتخاب پروژه"
                value={p.id}
                onChange={(e) => choose(+e.target.value)}
              >
                {projects.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <button onClick={() => open({ kind: "people", project: p })}>
                <Users />
                {fa(p.members.length)} عضو
              </button>
              {p.manage && (
                <button
                  aria-label="تنظیمات پروژه"
                  onClick={() => open({ kind: "settings", project: p })}
                >
                  <Settings2 />
                </button>
              )}
              <button
                aria-label="تازه‌سازی"
                onClick={reload}
                disabled={loading}
              >
                <RefreshCw />
              </button>
              {p.manage && (
                <button
                  className="primary"
                  onClick={() => open({ kind: "task", project: p })}
                >
                  <Plus />
                  تسک جدید
                </button>
              )}
            </div>
            <MemberRail
              key={p.id}
              project={p}
              actor={actor}
              scope={scope}
              busy={busy || loading}
              manage={() => open({ kind: "people", project: p })}
              reorder={(member, position) =>
                void change({ action: "orderMember", member, position })
              }
            />
            <div className="teamProgress">
              <span>
                {fa(completed)} از {fa(p.tasks.length)} انجام شده
              </span>
              <progress max={100} value={percent} />
              <b>{fa(percent)}٪</b>
            </div>
          </section>
          <div className="teamLine">
            <div className="teamSwitch">
              <button aria-pressed={!mine} onClick={() => only(false)}>
                همهٔ تیم
              </button>
              <button aria-pressed={mine} onClick={() => only(true)}>
                کارهای من
              </button>
            </div>
            <label className="teamFind">
              <Search />
              <input
                aria-label="جست‌وجوی تسک"
                placeholder="جست‌وجوی تسک…"
                value={query}
                type="search"
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className="teamSwitch">
              <button
                aria-pressed={!list}
                aria-label="برد"
                onClick={() => layout(false)}
              >
                <Kanban />
              </button>
              <button
                aria-label="فهرست"
                aria-pressed={list}
                onClick={() => layout(true)}
              >
                <List />
              </button>
            </div>
          </div>
          <div
            className={"taskBoard" + (list ? " taskList" : "")}
            aria-busy={busy}
          >
            {stages.map((stage) => {
              const rows = tasks.filter((t) => t.data.stage === stage);
              return (
                <section
                  className="taskLane"
                  data-stage={stage}
                  key={stage}
                  {...drop(stage)}
                >
                  <h2>
                    <i />
                    {labels[stage]}
                    <small>{fa(rows.length)}</small>
                    {p.manage && (
                      <button
                        aria-label={"افزودن به " + labels[stage]}
                        onClick={() =>
                          open({ kind: "task", project: p, stage })
                        }
                      >
                        <Plus />
                      </button>
                    )}
                  </h2>
                  {rows.map((t) => {
                    const a = t.data,
                      person = p.members.find((m) => m.id === a.assignee),
                      can = mayMove(p, t, actor);
                    return (
                      <article
                        key={t.id}
                        className="workCard"
                        data-picked={drag?.id === t.id}
                        data-before={over === t.id}
                        draggable={can && !busy}
                        onDragStart={(e) => {
                          pick(t);
                          e.dataTransfer.setData("text/plain", t.id);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={reset}
                        {...drop(stage, t.id)}
                      >
                        <button
                          className="taskDetail"
                          onClick={() =>
                            open({ kind: "task", project: p, task: t })
                          }
                        >
                          <span className="taskMeta">
                            <em data-level={a.priority}>
                              {levels[a.priority]}
                            </em>
                            {can && <GripVertical />}
                          </span>
                          <strong>{a.title}</strong>
                          {a.description && <small>{a.description}</small>}
                        </button>
                        <div className="taskWho">
                          <b>{person?.name.slice(0, 1) ?? "؟"}</b>
                          <span>{person?.name ?? "بدون مسئول"}</span>
                          {a.due && (
                            <time
                              dateTime={a.due}
                              data-late={
                                stage !== "done" &&
                                Date.parse(a.due + "T23:59:59") < Date.now()
                              }
                            >
                              <CalendarDays />
                              {dueDate(a.due)}
                            </time>
                          )}
                        </div>
                        {can && (
                          <select
                            disabled={busy}
                            aria-label={"انتقال " + a.title}
                            value={stage}
                            onChange={(e) => move(t, e.target.value as Stage)}
                          >
                            {stages.map((s) => (
                              <option key={s} value={s}>
                                {labels[s]}
                              </option>
                            ))}
                          </select>
                        )}
                      </article>
                    );
                  })}
                  {(!rows.length || drag) && (
                    <div className="laneEnd" data-over={over === stage}>
                      {drag ? "رها کردن در این مرحله" : "تسکی در این بخش نیست"}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
      {mode && (
        <Dialog
          mode={mode}
          actor={actor}
          admin={scope === "admin"}
          boards={projects}
          busy={busy}
          close={() => {
            open(undefined);
            reload();
          }}
          save={(cmd) =>
            change(cmd, mode.kind === "create" ? undefined : mode.project)
          }
        />
      )}
    </div>
  );
}
