import { useState } from "react";
import {
  Workflow,
  Plus,
  ArrowDown,
  ArrowUp,
  Trash2,
  GitBranch,
  ListChecks,
  Play,
  CheckCircle2,
  Timer,
  Layers,
} from "lucide-react";
import { collection, canEdit } from "../shared/storage";
import { NativeModal } from "../shared/ui/NativeModal";
import {
  schema,
  template,
  start,
  transition,
  choices,
  type Flow,
  type Step,
  type Run,
} from "../shared/flowModel";
import "./flows.css";
const useFlows = collection<Flow>("roozin-flows", schema);
const example: Flow = {
  ...template("درخواست خرید تجهیزات", "purchase"),
  version: 1,
  state: "منتشر شده",
};
const fa = (n: number) => n.toLocaleString("fa-IR");
function Diagram({
  steps,
  current,
  select,
}: {
  steps: Step[];
  current: number;
  select?: (i: number) => void;
}) {
  return (
    <div className="wfMap">
      <strong>شروع</strong>
      {steps.map((s, i) => (
        <div key={i}>
          <ArrowDown size={17} />
          <button
            disabled={!select}
            aria-pressed={current === i}
            onClick={() => select?.(i)}
          >
            {s.kind === "review" ? <GitBranch /> : <ListChecks />}
            <span>
              {fa(i + 1)} · {s.name || "بدون عنوان"}
              <small>{s.owner}</small>
            </span>
          </button>
          {s.kind === "review" && (
            <small>
              تأیید ↓ · رد ←{" "}
              {s.back && i ? "بازگشت به مرحله " + fa(i) : "پایان"}
            </small>
          )}
        </div>
      ))}
      <ArrowDown size={17} />
      <strong>پایان</strong>
    </div>
  );
}
function Execution({ run, update }: { run: Run; update: (r: Run) => void }) {
  const [note, type] = useState("");
  const step = run.steps[run.index];
  const active = choices(run);
  return (
    <div className="wf wfExecution">
      <div className="wfLine">
        <b>{run.status}</b>نسخه {fa(run.version)} · مرحله {fa(run.index + 1)} از{" "}
        {fa(run.steps.length)}
      </div>
      <progress
        max={run.steps.length}
        value={run.status === "تکمیل" ? run.steps.length : run.index}
      />
      {active.length > 0 && (
        <>
          <h3>
            {step.name} · {step.owner}
          </h3>
          {step.kind === "review" && (
            <small>
              {step.back && run.index
                ? "رد به مرحله قبل برمی‌گردد."
                : "رد، اجرا را خاتمه می‌دهد."}
            </small>
          )}
          <textarea
            aria-label="یادداشت اجرا"
            placeholder="یادداشت این مرحله…"
            maxLength={400}
            value={note}
            onChange={(e) => type(e.target.value)}
          />
          <div className="wfLine">
            {active.map((a) => (
              <button
                className={a === "لغو" || a === "رد" ? "wfDanger" : "wfAction"}
                key={a}
                onClick={() => {
                  if (
                    (a === "لغو" || a === "رد") &&
                    !window.confirm("عملیات «" + a + "» انجام شود؟")
                  )
                    return;
                  update(transition(run, a, note));
                  type("");
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </>
      )}
      <h3>تاریخچهٔ اجرا</h3>
      {run.log
        .slice()
        .reverse()
        .map((event, i) => (
          <div key={i} className="wfEvent">
            <b>
              {event.action} · {event.name}
            </b>
            <small>{new Date(event.at).toLocaleString("fa-IR")}</small>
            {event.note}
          </div>
        ))}
    </div>
  );
}
export default function Flows() {
  const { items, save, storage } = useFlows();
  const flows = items.some((f) => f.id === example.id)
    ? items
    : [...items, example];
  const [id, pick] = useState(example.id),
    [draft, edit] = useState<Flow>(),
    [index, focus] = useState(0),
    [panel, modal] = useState(""),
    [title, type] = useState(""),
    [tab, view] = useState(false);
  const flow = flows.find((f) => f.id === id) ?? example;
  const shown = draft ?? flow;
  const step = shown.steps[index];
  const running = flow.runs.find((r) => r.id === panel);
  const active = shown.runs.filter((r) => choices(r).length);
  function change(patch: Partial<Step>) {
    edit({
      ...shown,
      steps: shown.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    });
  }
  function move(to: number) {
    const steps = shown.steps.slice();
    steps.splice(to, 0, ...steps.splice(index, 1));
    edit({ ...shown, steps });
    focus(to);
  }
  function store(next: Flow) {
    save(next);
    pick(next.id);
    edit(undefined);
    focus(0);
  }
  if (!canEdit(storage.phase))
    return storage.phase === "loading" ? (
      <p>در حال بارگذاری…</p>
    ) : (
      <button onClick={storage.retry}>خطای خواندن · تلاش دوباره</button>
    );
  return (
    <div className="wf" dir="rtl">
      <header>
        <div>
          <h1>
            <Workflow />
            مدیریت فرایندها
          </h1>
          <p>طراحی گردش کار و پیگیری اجرای دستی مراحل</p>
        </div>
        <button
          disabled={!!draft}
          onClick={() => {
            edit(template(""));
            focus(0);
            view(false);
          }}
        >
          <Plus />
          فرایند جدید
        </button>
      </header>
      {storage.phase === "unsaved" && (
        <button onClick={storage.retry}>تغییرات ذخیره نشد · تلاش دوباره</button>
      )}
      <div className="wfBar">
        <select
          aria-label="فرایند"
          disabled={!!draft}
          value={draft?.id ?? flow.id}
          onChange={(e) => {
            pick(e.target.value);
            focus(0);
          }}
        >
          {draft && !flows.some((f) => f.id === draft.id) && (
            <option value={draft.id}>فرایند جدید</option>
          )}
          {flows.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
        <span>
          {draft ? "در حال طراحی" : flow.state} · نسخه {fa(shown.version)}
        </span>
        {!draft && (
          <>
            <button
              onClick={() => {
                view(false);
                edit(flow);
              }}
            >
              ویرایش طرح
            </button>
            <button
              onClick={() =>
                store({
                  ...flow,
                  state: flow.state === "بایگانی" ? "پیش‌نویس" : "بایگانی",
                })
              }
            >
              {flow.state === "بایگانی" ? "بازیابی" : "بایگانی"}
            </button>
            <button
              className="wfAction"
              disabled={flow.state !== "منتشر شده"}
              onClick={() => {
                type("");
                modal("new");
              }}
            >
              <Play size={16} />
              اجرای جدید
            </button>
          </>
        )}
      </div>
      <div className="wfStats">
        {(
          [
            ["مراحل", shown.steps.length, Layers],
            ["در جریان", active.length, Timer],
            [
              "تکمیل‌شده",
              shown.runs.filter((r) => r.status === "تکمیل").length,
              CheckCircle2,
            ],
          ] as const
        ).map(([label, n, Icon]) => (
          <div key={label}>
            <Icon />
            {label}
            <b>{fa(n)}</b>
          </div>
        ))}
      </div>
      <div className="wfLine">
        <button aria-pressed={!tab} onClick={() => view(false)}>
          نقشهٔ فرایند
        </button>
        <button
          disabled={!!draft}
          aria-pressed={tab}
          onClick={() => view(true)}
        >
          اجراها و سوابق ({fa(shown.runs.length)})
        </button>
      </div>
      {tab ? (
        <section>
          {!flow.runs.length && (
            <p>
              هنوز اجرایی ثبت نشده است. پس از انتشار طرح، اجرای جدید بسازید.
            </p>
          )}
          {flow.runs.map((r) => (
            <button key={r.id} className="wfRun" onClick={() => modal(r.id)}>
              <b>{r.title}</b>
              <span>{r.steps[r.index].name}</span>
              <small>نسخه {fa(r.version)}</small>
              <strong>{r.status}</strong>
            </button>
          ))}
        </section>
      ) : (
        <div className="wfLayout">
          <Diagram steps={shown.steps} current={index} select={focus} />
          <section>
            {draft ? (
              <>
                <label>
                  نام فرایند
                  <input
                    maxLength={60}
                    value={draft.name}
                    onChange={(e) => edit({ ...draft, name: e.target.value })}
                  />
                </label>
                <div className="wfLine">
                  <b>مرحله {fa(index + 1)}</b>
                  <button
                    aria-label="بالا"
                    disabled={!index}
                    onClick={() => move(index - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    aria-label="پایین"
                    disabled={index === shown.steps.length - 1}
                    onClick={() => move(index + 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    aria-label="حذف مرحله"
                    disabled={shown.steps.length === 1}
                    onClick={() => {
                      edit({
                        ...draft,
                        steps: draft.steps.filter((_, i) => i !== index),
                      });
                      focus(Math.max(0, index - 1));
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
                <label>
                  عنوان مرحله
                  <input
                    maxLength={60}
                    value={step.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </label>
                <label>
                  مسئول
                  <input
                    maxLength={40}
                    value={step.owner}
                    onChange={(e) => change({ owner: e.target.value })}
                  />
                </label>
                <label>
                  نوع مرحله
                  <select
                    value={step.kind}
                    onChange={(e) =>
                      change({
                        kind: e.target.value === "task" ? "task" : "review",
                      })
                    }
                  >
                    <option value="task">فعالیت</option>
                    <option value="review">تصمیم و تأیید</option>
                  </select>
                </label>
                {step.kind === "review" && index > 0 && (
                  <label>
                    <input
                      type="checkbox"
                      checked={step.back}
                      onChange={(e) => change({ back: e.target.checked })}
                    />{" "}
                    بازگشت به مرحله قبل در صورت رد
                  </label>
                )}
                <button
                  onClick={() => {
                    edit({
                      ...draft,
                      steps: [
                        ...draft.steps,
                        {
                          name: "فعالیت جدید",
                          owner: "تیم اجرا",
                          kind: "task",
                          back: false,
                        },
                      ],
                    });
                    focus(draft.steps.length);
                  }}
                >
                  <Plus /> افزودن مرحله
                </button>
                <div className="wfLine">
                  <button
                    className="wfAction"
                    disabled={!schema.safeParse(draft).success}
                    onClick={() => store({ ...draft, state: "پیش‌نویس" })}
                  >
                    ذخیره پیش‌نویس
                  </button>
                  <button
                    onClick={() => {
                      edit(undefined);
                      focus(0);
                    }}
                  >
                    انصراف
                  </button>
                </div>
              </>
            ) : (
              <>
                <small>
                  مرحله {fa(index + 1)} ·{" "}
                  {step.kind === "task" ? "فعالیت" : "تصمیم"}
                </small>
                <h2>{step.name}</h2>
                <p>مسئول · {step.owner}</p>
                <p>مسیر موفق · {flow.steps[index + 1]?.name ?? "پایان"}</p>
                {step.kind === "review" && (
                  <p>
                    مسیر رد ·{" "}
                    {step.back && index
                      ? flow.steps[index - 1].name
                      : "پایان با رد درخواست"}
                  </p>
                )}
                {flow.state === "پیش‌نویس" && (
                  <button
                    className="wfAction"
                    onClick={() =>
                      store({
                        ...flow,
                        state: "منتشر شده",
                        version: flow.version + 1,
                      })
                    }
                  >
                    انتشار نسخه {fa(flow.version + 1)}
                  </button>
                )}
                <small>
                  اجراهای قبلی با نسخهٔ خود ادامه پیدا می‌کنند. داده‌ها فقط در
                  این مرورگر ذخیره می‌شوند.
                </small>
              </>
            )}
          </section>
        </div>
      )}
      {panel && (
        <NativeModal
          title={running?.title ?? "اجرای جدید"}
          close={() => modal("")}
        >
          {running ? (
            <Execution
              run={running}
              update={(next) =>
                save({
                  ...flow,
                  runs: flow.runs.map((r) => (r.id === next.id ? next : r)),
                })
              }
            />
          ) : (
            <form
              className="wf"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim()) return;
                const run = start(flow, title);
                save({ ...flow, runs: [run, ...flow.runs] });
                view(true);
                modal(run.id);
              }}
            >
              <label>
                عنوان درخواست
                <input
                  maxLength={90}
                  value={title}
                  onChange={(e) => type(e.target.value)}
                  placeholder="مثلاً خرید لپ‌تاپ تیم طراحی"
                />
              </label>
              <button className="wfAction" disabled={!title.trim()}>
                شروع اجرا
              </button>
            </form>
          )}
        </NativeModal>
      )}
    </div>
  );
}
