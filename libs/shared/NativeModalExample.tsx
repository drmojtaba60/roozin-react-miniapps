import { useState } from "react";
import { NativeModal, type NativeModalProps } from "./ui/NativeModal";
import {
  NativeModalService,
  type NativeModalContentProps,
} from "./ui/NativeModalService";
import { ModalServiceExample } from "./ModalServiceExample";
import { Modal } from "./ui/overlays";

const primary = "!bg-violet-700 hover:!bg-violet-800 !text-white !px-5";
const secondary = "border border-(--rz-border) !px-4";
function NameEditor({
  payload,
  ok,
  cancel,
}: NativeModalContentProps<{ name: string }, string>) {
  const [name, set] = useState(payload.name);
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) ok(name.trim());
      }}
    >
      <label className="grid gap-2">
        نام نمایشی
        <input
          className="rounded-xl p-3"
          value={name}
          onChange={(e) => set(e.target.value)}
          maxLength={70}
          required
        />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className={secondary} onClick={cancel}>
          لغو
        </button>
        <button className={primary} type="submit" disabled={!name.trim()}>
          ذخیره
        </button>
      </div>
    </form>
  );
}

export function NativeModalExample() {
  const [native, setNative] = useState(true);
  const [opened, open] = useState(false);
  const [name, setName] = useState("روزین");
  const [message, setMessage] = useState("");
  const [size, resize] = useState<NonNullable<NativeModalProps["size"]>>("md");
  const [placement, place] = useState<
    "center" | NonNullable<NativeModalProps["placement"]>
  >("center");
  const [dismissible, dismiss] = useState(false);
  const options = {
    size,
    dismissible,
    drawer: placement !== "center",
    placement: placement === "center" ? ("left" as const) : placement,
  };
  const Layer = native ? NativeModal : Modal;
  async function edit() {
    const result = await NativeModalService.open(
      "ویرایش نام",
      NameEditor,
      { name },
      options,
    );
    if (result.ok) setName(result.data);
    setMessage(result.ok ? "نام ذخیره شد — " + result.data : "ویرایش لغو شد.");
  }
  async function confirm() {
    const result = await NativeModalService.open(
      "تأیید نام",
      `نام «${name}» تأیید شود؟`,
      name,
      { ...options, tone: "success", okText: "تأیید نام" },
    );
    setMessage(result.ok ? "نام تأیید شد — " + result.data : "تأیید لغو شد.");
  }
  async function queue() {
    const answers = await Promise.all(
      [1, 2].map((n) =>
        NativeModalService.open(
          "درخواست " + n.toLocaleString("fa"),
          "این پیام بخشی از صف نمونه است.",
          n,
          options,
        ),
      ),
    );
    setMessage(
      answers
        .map(
          (answer, i) =>
            `پیام ${(i + 1).toLocaleString("fa")} ${answer.ok ? "تأیید شد" : "لغو شد"}`,
        )
        .join("، "),
    );
  }
  return (
    <div className="rounded-3xl border border-(--line) bg-(--surface) overflow-hidden shadow-sm">
      <div className="flex flex-wrap gap-3 justify-between items-center p-5 bg-linear-to-l from-(--tint) to-(--surface)">
        <h2>پنجره‌ها و فرم‌های تعاملی</h2>
        <div
          role="group"
          aria-label="نسخهٔ پنجره"
          className="flex bg-(--soft) p-1 rounded-xl"
        >
          {[true, false].map((v) => (
            <button
              type="button"
              key={String(v)}
              aria-pressed={native === v}
              onClick={() => setNative(v)}
              className="aria-pressed:!bg-(--surface) aria-pressed:shadow-sm aria-pressed:text-(--accent)"
            >
              {v ? "مودال نیتیو" : "مودال قبلی"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 p-5">
        <div className="flex flex-wrap items-center gap-4">
          <label>
            اندازه{" "}
            <select
              className="rounded-xl p-2 bg-(--soft)"
              value={size}
              onChange={(e) => resize(e.target.value as typeof size)}
            >
              <option value="sm">کوچک</option>
              <option value="md">متوسط</option>
              <option value="lg">بزرگ</option>
              <option value="xl">خیلی بزرگ</option>
            </select>
          </label>
          <label>
            جایگاه{" "}
            <select
              className="rounded-xl p-2 bg-(--soft)"
              value={placement}
              onChange={(e) => place(e.target.value as typeof placement)}
            >
              <option value="center">وسط</option>
              <option value="right">راست</option>
              <option value="left">چپ</option>
              <option value="top">بالا</option>
              <option value="bottom">پایین</option>
            </select>
          </label>
          <label className="flex gap-2 items-center text-sm">
            <input
              type="checkbox"
              className="!w-4 !h-4 accent-violet-600"
              checked={dismissible}
              onChange={(e) => dismiss(e.target.checked)}
            />
            بستن با کلیک بیرون
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={() => open(true)}>
            نمایش پنجره
          </button>
          {native && (
            <>
              <button type="button" className={secondary} onClick={confirm}>
                پیام متنی
              </button>
              <button type="button" className={secondary} onClick={edit}>
                فرم پویا
              </button>
              <button type="button" className={secondary} onClick={queue}>
                آزمون صف
              </button>
            </>
          )}
        </div>
        {native ? (
          <div className="text-sm text-(--muted)" role="status">
            {message || "نام فعلی — " + name}
          </div>
        ) : (
          <ModalServiceExample />
        )}
      </div>
      {opened && (
        <Layer
          {...options}
          title="مشخصات کاربر"
          description="پیش‌نمایش کارت کاربری"
          close={() => open(false)}
          footer={
            <button
              type="button"
              className={primary}
              onClick={() => open(false)}
            >
              متوجه شدم
            </button>
          }
        >
          <div className="flex items-center gap-4 p-4 bg-(--soft) rounded-2xl">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-linear-to-bl from-violet-500 to-indigo-800 text-white text-xl">
              {name[0]}
            </span>
            <div className="min-w-0 wrap-anywhere">
              <strong>{name}</strong>
              <p>عضو تیم طراحی</p>
            </div>
          </div>
        </Layer>
      )}
    </div>
  );
}
