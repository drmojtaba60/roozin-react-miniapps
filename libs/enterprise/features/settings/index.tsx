import { useEffect, useState } from "react";
import {
  Cpu,
  Check,
  Plus,
  Power,
  Radio,
  Database,
  ShieldCheck,
  RefreshCw,
  CloudDownload,
  KeyRound,
  SlidersHorizontal,
} from "lucide-react";
import { Session } from "../../ui/Session";
import { apiError } from "../../data/http";
import {
  readConfig,
  updateConfig,
  probe,
  type Draft,
  type Config,
  type Setting,
  type Change,
} from "../../data/settings";
import "./settings.css";

const empty: Setting = { name: "", kind: "text", value: "" };
const kinds = {
  text: "متن",
  number: "عدد",
  boolean: "منطقی",
  json: "JSON",
  secret: "محرمانه",
};
const fresh = (baseUrl: string): Draft => ({
  name: "",
  apiKey: "",
  baseUrl,
  models: [],
  model: "",
  enabled: true,
});
function Center() {
  const [config, set] = useState<Config>(),
    [tab, switchTo] = useState<"providers" | "values">("providers");
  const [draft, edit] = useState<Draft>(fresh("")),
    [candidate, type] = useState(""),
    [options, offer] = useState<string[]>([]),
    [setting, write] = useState(empty);
  const [busy, lock] = useState(""),
    [error, warn] = useState(""),
    [notice, report] = useState(""),
    [rev, refresh] = useState(0);
  function reset(item?: Draft) {
    edit(item ?? fresh(""));
    type("");
    offer([]);
    warn("");
    report("");
  }
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      lock("دریافت تنظیمات");
      warn("");
      try {
        const data = await readConfig(ctrl.signal);
        if (ctrl.signal.aborted) return;
        set(data);
        const p = data.providers.find((x) => x.id === data.selected);
        reset(p ? { ...p, apiKey: "" } : fresh(data.allowed[0] ?? ""));
      } catch (e) {
        if (!ctrl.signal.aborted) warn(apiError(e).message);
      } finally {
        if (!ctrl.signal.aborted) lock("");
      }
    }
    void load();
    return () => ctrl.abort();
  }, [rev]);
  const selected = config?.providers.find((p) => p.id === config.selected);
  const old = config?.providers.find((p) => p.id === draft.id);
  function patch(update: Partial<Draft>) {
    edit({ ...draft, ...update });
    warn("");
    report("");
  }
  async function run(label: string, fn: () => Promise<void>) {
    if (busy) return;
    lock(label);
    warn("");
    report("");
    try {
      await fn();
    } catch (e) {
      warn(apiError(e).message);
    } finally {
      lock("");
    }
  }
  function save(change: Change) {
    if (!config) return;
    void run("ذخیره تغییرات", async () => {
      const data = await updateConfig(config.version, change);
      set(data);
      if (change.action === "save") {
        const p = data.providers.at(-1)!;
        reset({ ...p, apiKey: "" });
      } else if (change.action === "set" || change.action === "remove") {
        write(empty);
      } else if (change.action === "toggle" && change.id === draft.id)
        patch({
          enabled: data.providers.find((p) => p.id === draft.id)!.enabled,
        });
      report("تغییرات ذخیره شد.");
    });
  }
  function check(discover: boolean) {
    void run(discover ? "دریافت فهرست مدل‌ها" : "آزمایش مدل", async () => {
      const result = await probe(draft, discover);
      if (discover) offer(result.models);
      report(
        (discover
          ? result.models.length.toLocaleString("fa") + " مدل دریافت شد"
          : "پاسخ معتبر از " + draft.model + " دریافت شد") +
          " · " +
          result.ms.toLocaleString("fa") +
          " میلی‌ثانیه",
      );
    });
  }
  const feedback = (
    <div aria-live="polite">
      {busy || notice ? (
        <p className="cfgNotice">{busy || notice}</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : null}
    </div>
  );
  return (
    <div className="cfg">
      <div className="cfgHero">
        <Cpu />
        <div>
          <h1>مرکز تنظیمات</h1>
          <p>سرویس گفتگو و تنظیمات برنامه</p>
        </div>
        <div className="cfgCurrent">
          <Radio />
          {selected
            ? selected.enabled
              ? "مدل منتخب"
              : "گفتگو غیرفعال است"
            : "تنظیمات سرور"}
          <bdi>{selected && selected.name + " · " + selected.model}</bdi>
        </div>
      </div>
      <div className="cfgLine">
        <button
          disabled={!!busy}
          aria-pressed={tab === "providers"}
          onClick={() => {
            switchTo("providers");
            warn("");
            report("");
          }}
        >
          <SlidersHorizontal />
          سرویس‌های هوش مصنوعی
        </button>
        <button
          disabled={!!busy}
          aria-pressed={tab === "values"}
          onClick={() => {
            switchTo("values");
            warn("");
            report("");
          }}
        >
          <Database />
          تنظیمات برنامه
        </button>
        <button
          className="cfgRefresh"
          aria-label="بازخوانی تنظیمات"
          disabled={!!busy}
          onClick={() => refresh(rev + 1)}
        >
          <RefreshCw />
        </button>
      </div>
      {!config ? (
        feedback
      ) : (
        <fieldset disabled={!!busy} className="cfgGrid">
          {tab === "providers" ? (
            <>
              <section>
                <div className="cfgLine">
                  <h2>
                    سرویس‌ها · {config.providers.length.toLocaleString("fa")}
                  </h2>
                  <button
                    className="primary"
                    onClick={() => reset(fresh(config.allowed[0] ?? ""))}
                  >
                    <Plus />
                    افزودن
                  </button>
                </div>
                {!config.providers.length && (
                  <p className="quietState">
                    اولین سرویس را در فرم اتصال تعریف کنید. با ذخیره، همین سرویس
                    انتخاب می‌شود.
                  </p>
                )}
                {config.providers.map((p) => (
                  <article
                    key={p.id}
                    data-selected={config.selected === p.id}
                    data-editing={draft.id === p.id}
                  >
                    <button
                      className="cfgPick"
                      onClick={() => reset({ ...p, apiKey: "" })}
                    >
                      <Cpu />
                      <span>
                        <strong>{p.name}</strong>
                        <bdi>{p.model}</bdi>
                      </span>
                      {p.id === config.selected && (
                        <small>
                          <Check />
                          منتخب
                        </small>
                      )}
                    </button>
                    <div className="cfgLine">
                      <small className={p.enabled ? "cfgOn" : ""}>
                        {p.enabled ? "فعال" : "غیرفعال"} ·{" "}
                        {p.models.length.toLocaleString("fa")} مدل
                      </small>
                      <button
                        onClick={() => save({ action: "toggle", id: p.id })}
                      >
                        <Power />
                        {p.enabled ? "غیرفعال کردن" : "فعال کردن"}
                      </button>
                      {p.id !== config.selected && (
                        <button
                          disabled={!p.enabled}
                          onClick={() => save({ action: "select", id: p.id })}
                        >
                          انتخاب برای چت
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </section>
              <form
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  save({ action: "save", provider: draft });
                }}
              >
                <h2>{old ? "ویرایش سرویس" : "اتصال سرویس جدید"}</h2>
                <label>
                  نام سرویس
                  <input
                    required
                    maxLength={80}
                    placeholder="مثلاً دستیار فروش"
                    value={draft.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                </label>
                <label>
                  آدرس پایه · Base URL
                  <input
                    type="url"
                    list="provider-addresses"
                    required
                    maxLength={2048}
                    autoComplete="off"
                    placeholder="https://models.example.com/v1"
                    dir="ltr"
                    value={draft.baseUrl}
                    onChange={(e) => {
                      patch({
                        baseUrl: e.target.value,
                        apiKey: "",
                      });
                      offer([]);
                      type("");
                    }}
                  />
                  <datalist id="provider-addresses">
                    {[
                      ...new Set([
                        ...config.allowed,
                        ...config.providers.map((p) => p.baseUrl),
                      ]),
                    ].map((url) => (
                      <option key={url} value={url} />
                    ))}
                  </datalist>
                  <small>
                    آدرس عمومی HTTPS را وارد یا از پیشنهادها انتخاب کنید. مسیر
                    نهایی مدل‌ها و چت خودکار اضافه می‌شود. برای تغییر مقصد، کلید
                    را دوباره وارد کنید.
                  </small>
                </label>
                <label>
                  کلید اتصال · API Key
                  <input
                    dir="ltr"
                    autoComplete="new-password"
                    type="password"
                    maxLength={4096}
                    required={old?.baseUrl !== draft.baseUrl}
                    placeholder={
                      old?.baseUrl === draft.baseUrl
                        ? "برای حفظ کلید قبلی خالی بگذارید"
                        : "API key"
                    }
                    value={draft.apiKey}
                    onChange={(e) => {
                      patch({ apiKey: e.target.value });
                      offer([]);
                    }}
                  />
                </label>
                <small>
                  <ShieldCheck />
                  کلید ذخیره‌شده فقط در سرور خوانده می‌شود.
                </small>
                <div className="cfgLine">
                  <h3>مدل‌ها</h3>
                  <button type="button" onClick={() => check(true)}>
                    <CloudDownload />
                    دریافت از سرویس
                  </button>
                </div>
                {options.length > 0 && (
                  <select
                    aria-label="مدل‌های سرویس"
                    dir="ltr"
                    value={options.includes(candidate) ? candidate : ""}
                    onChange={(e) => type(e.target.value)}
                  >
                    <option value="">انتخاب مدل دریافتی</option>
                    {options.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                )}
                <div className="cfgLine">
                  <input
                    aria-label="شناسه مدل"
                    placeholder="model-id"
                    dir="ltr"
                    maxLength={200}
                    value={candidate}
                    onChange={(e) => type(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={!candidate.trim()}
                    onClick={() => {
                      const model = candidate.trim();
                      patch({
                        model,
                        models: [...new Set([...draft.models, model])],
                      });
                      type("");
                    }}
                  >
                    <Plus />
                    افزودن مدل
                  </button>
                </div>
                {draft.models.map((m) => (
                  <div key={m} className="cfgLine">
                    <label className="cfgRadio">
                      <input
                        type="radio"
                        name="model"
                        checked={m === draft.model}
                        onChange={() => patch({ model: m })}
                      />
                      <bdi>{m}</bdi>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const models = draft.models.filter((x) => x !== m);
                        patch({
                          models,
                          model:
                            m === draft.model ? (models[0] ?? "") : draft.model,
                        });
                      }}
                    >
                      حذف
                    </button>
                  </div>
                ))}
                <label className="cfgRadio">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) => patch({ enabled: e.target.checked })}
                  />
                  فعال برای گفتگو
                </label>
                <small>
                  تست زنده یک درخواست کوتاه به مدل می‌فرستد و ممکن است هزینه
                  داشته باشد. تست، تنظیمات را ذخیره نمی‌کند.
                </small>
                {feedback}
                <div className="cfgLine">
                  <button
                    className="primary"
                    disabled={!draft.model || !!candidate.trim()}
                  >
                    ذخیره سرویس
                  </button>
                  <button
                    type="button"
                    disabled={!draft.model || !!candidate.trim()}
                    onClick={() => check(false)}
                  >
                    <Radio />
                    تست زنده
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <section>
                <h2>کلیدهای SQLite</h2>
                {!config.settings.length && (
                  <p className="quietState">هنوز تنظیمی ثبت نشده است.</p>
                )}
                {config.settings.map((s) => (
                  <article key={s.name}>
                    <button
                      className="cfgPick"
                      onClick={() => {
                        write(s);
                        report("");
                        warn("");
                      }}
                    >
                      <KeyRound />
                      <span>
                        <bdi>{s.name}</bdi>
                        <small>{kinds[s.kind]}</small>
                      </span>
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm("این مقدار حذف و پیش‌فرض سرور استفاده شود؟")
                        )
                          save({ action: "remove", setting: s });
                      }}
                    >
                      حذف
                    </button>
                  </article>
                ))}
              </section>
              <form
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  save({ action: "set", setting });
                }}
              >
                <div className="cfgLine">
                  <h2>تنظیم برنامه</h2>
                  <button type="button" onClick={() => write(empty)}>
                    جدید
                  </button>
                </div>
                <label>
                  نام کلید
                  <input
                    required
                    dir="ltr"
                    placeholder="Chat:SystemPrompt"
                    maxLength={120}
                    value={setting.name}
                    onChange={(e) =>
                      write({ ...setting, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  نوع مقدار
                  <select
                    value={setting.kind}
                    onChange={(e) =>
                      write({
                        ...setting,
                        kind: e.target.value as Setting["kind"],
                        value: "",
                      })
                    }
                  >
                    {Object.entries(kinds).map(([v, t]) => (
                      <option value={v} key={v}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  مقدار
                  {setting.kind === "secret" ? (
                    <input
                      required
                      type="password"
                      autoComplete="new-password"
                      placeholder="کلید جدید"
                      value={setting.value}
                      onChange={(e) =>
                        write({ ...setting, value: e.target.value })
                      }
                    />
                  ) : (
                    <textarea
                      required
                      rows={5}
                      maxLength={16000}
                      dir="auto"
                      value={setting.value}
                      onChange={(e) =>
                        write({ ...setting, value: e.target.value })
                      }
                    />
                  )}
                </label>
                <small>
                  مقدار SQLite بر تنظیم هم‌نام در بخش Runtime اولویت دارد. برای
                  تغییر دستور مدل از کلید متنی Chat:SystemPrompt استفاده کنید.
                </small>
                {feedback}
                <button className="primary">ذخیره تنظیم</button>
              </form>
            </>
          )}
        </fieldset>
      )}
    </div>
  );
}
export default function SettingsAdmin() {
  return <Session scope="admin">{(user) => <Center key={user.id} />}</Session>;
}
