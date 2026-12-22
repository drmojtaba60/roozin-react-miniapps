import { Button, IconButton, ConfirmDialog, Modal, Input } from "./ui";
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
      <Button onClick={add}>
        <Plus />
        {label}
      </Button>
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
      <IconButton label={"ویرایش " + title} icon={<Pencil />} onClick={edit} />
      <ConfirmDialog
        trigger={
          <IconButton tone="danger" label={"حذف " + title} icon={<Trash2 />} />
        }
        title="تأیید حذف"
        description={"«" + title + "» حذف شود؟"}
        onConfirm={remove}
      />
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
        <Input
          label="عنوان"
          required
          autoFocus
          value={value}
          onChange={(e) => change(e.target.value)}
        />

        {children}
        <Button type="submit" disabled={!valid || !value.trim()}>
          ذخیره
        </Button>
      </form>
    </Modal>
  );
}
