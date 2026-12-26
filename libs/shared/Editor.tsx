import type { z } from "zod";
import { ZodForm } from "./forms/ZodForm";
import { Input } from "./ui/fields";
import { Button, IconButton } from "./ui/actions";
import { ConfirmDialog, Modal } from "./ui/overlays";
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
export function Editor<
  S extends z.ZodType<{ title: string }, { title: string }>,
>({
  title,
  schema,
  draft,
  change,
  close,
  save,
  children,
  fields,
}: {
  title: string;
  schema: S;
  draft: z.input<S>;
  change: (title: string) => void;
  close: () => void;
  save: (data: z.output<S>) => void;
  children?:
    | React.ReactNode
    | ((errors: Partial<Record<keyof z.input<S>, string>>) => React.ReactNode);
  fields: readonly (keyof z.input<S> & string)[];
}) {
  return (
    <Modal title={title} close={close}>
      <ZodForm
        schema={schema}
        draft={draft}
        fields={fields}
        onValid={(data) => {
          save(data);
          close();
        }}
      >
        {(errors) => (
          <>
            <Input
              name="title"
              label="عنوان"
              required
              autoFocus
              value={draft.title}
              error={errors.title}
              onChange={(e) => change(e.target.value)}
            />
            {typeof children === "function" ? children(errors) : children}
            <Button type="submit">ذخیره</Button>
          </>
        )}
      </ZodForm>
    </Modal>
  );
}
