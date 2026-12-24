import { useState, type ReactElement, type ReactNode } from "react";
import { Popover } from "radix-ui";
import { toast } from "sonner";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { Button, type Tone } from "./actions";
const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};
type Status = keyof typeof icons;
/** پیام کوتاه برای بازخورد فوری است. اعلان مفصل می‌تواند اقدام بعدی را نیز ارائه کند. */
export function Message(text: string, type: Status = "info", duration = 2500) {
  return toast[type](text, { duration, position: "bottom-center" });
}
export function Notification({
  title,
  description,
  type = "info",
  action,
  duration = 6000,
}: {
  title: string;
  description: ReactNode;
  type?: Status;
  action?: { label: string; onClick: () => void };
  duration?: number;
}) {
  return toast[type](title, {
    description,
    action,
    duration,
    closeButton: true,
    position: "top-left",
  });
}
export function Tag({
  children,
  tone = "brand",
  icon,
  onRemove,
  label = "حذف برچسب",
}: {
  children: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  onRemove?: () => void;
  label?: string;
}) {
  return (
    <span className="ru-tag" data-tone={tone}>
      {icon}
      {children}
      {onRemove && (
        <button type="button" aria-label={label} onClick={onRemove}>
          <X />
        </button>
      )}
    </span>
  );
}
export function Result({
  status = "success",
  title,
  description,
  actions,
}: {
  status?: Status;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const Icon = icons[status];
  return (
    <div
      className="ru-result"
      data-tone={status === "error" ? "danger" : status}
    >
      <div role={status === "error" ? "alert" : "status"}>
        <Icon aria-hidden />
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {actions}
    </div>
  );
}
export function Popconfirm({
  trigger,
  title,
  description,
  onConfirm,
  confirmText = "تأیید",
  cancelText = "انصراف",
  danger = true,
}: {
  trigger: ReactElement;
  title: string;
  description?: ReactNode;
  onConfirm: () => void | Promise<void>;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}) {
  const [open, set] = useState(false),
    [busy, wait] = useState(false),
    [failed, fail] = useState(false);
  async function confirm() {
    wait(true);
    fail(false);
    try {
      await onConfirm();
      set(false);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <Popover.Root
      open={open}
      onOpenChange={(v) => {
        if (!busy) {
          set(v);
          fail(false);
        }
      }}
    >
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="rz-float ru-confirm"
          aria-label={title}
          collisionPadding={10}
          sideOffset={6}
          side="top"
        >
          <strong>{title}</strong>
          {description && <p>{description}</p>}
          {failed && <p role="alert">عملیات انجام نشد. دوباره تلاش کنید.</p>}
          <div className="flex gap-2">
            <Popover.Close asChild>
              <Button disabled={busy} variant="outline" size="sm">
                {cancelText}
              </Button>
            </Popover.Close>
            <Button
              busy={busy}
              onClick={confirm}
              size="sm"
              tone={danger ? "danger" : "brand"}
            >
              {confirmText}
            </Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
