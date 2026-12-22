import { Modal } from "./index";
import { Pencil, Trash2, Plus } from "lucide-react";
export function Heading({
  title,
  add,
  label,
}: {
  title: string;
  add: () => void;
  label: string;
}) {
  return (
    <header>
      <h1>{title}</h1>
      <button className="primary" onClick={add}>
        <Plus />
        {label}
      </button>
    </header>
  );
}
export function Actions({
  title,
  edit,
  remove,
}: {
  title: string;
  edit: () => void;
  remove: () => void;
}) {
  return (
    <div className="flex">
      <button aria-label={"ویرایش " + title} onClick={edit}>
        <Pencil />
      </button>
      <button
        aria-label={"حذف " + title}
        onClick={() => {
          if (confirm("«" + title + "» حذف شود؟")) remove();
        }}
      >
        <Trash2 />
      </button>
    </div>
  );
}
/** تغییرات پیش‌نویس فقط با ارسال معتبر فرم به مخزن منتقل می‌شوند. */
export function Editor({
  title,
  value,
  change,
  close,
  save,
  valid = true,
  children,
}: {
  title: string;
  value: string;
  change: (s: string) => void;
  close: () => void;
  save: () => void;
  valid?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Modal title={title} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim() && valid) {
            save();
            close();
          }
        }}
      >
        <label>
          عنوان
          <input
            required
            autoFocus
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        {children}
        <button disabled={!valid || !value.trim()} className="primary">
          ذخیره
        </button>
      </form>
    </Modal>
  );
}
