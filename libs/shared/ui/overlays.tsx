import type { ReactNode, ReactElement } from "react";
import { useState } from "react";
import {
  Dialog as D,
  AlertDialog as A,
  Popover as P,
  HoverCard as H,
  DropdownMenu as M,
  Tooltip as T,
  Accordion as F,
  Tabs as B,
  Direction,
} from "radix-ui";
import { X } from "lucide-react";
import { Toaster } from "sonner";
import { Button, IconButton } from "./actions";
export { toast } from "sonner";
export function UIProvider({
  children,
  dir = "rtl",
}: {
  children: ReactNode;
  dir?: "rtl" | "ltr";
}) {
  return (
    <Direction.Provider dir={dir}>
      <T.Provider delayDuration={350}>
        {children}
        <Toaster
          offset={{ top: 88 }}
          mobileOffset={{ top: 154 }}
          dir={dir}
          position="bottom-center"
          toastOptions={{ className: "rz-toast" }}
        />
      </T.Provider>
    </Direction.Provider>
  );
}
export type DialogProps = {
  title: string;
  description?: ReactNode;
  close: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  dismissible?: boolean;
  drawer?: boolean;
  placement?: "left" | "right" | "top" | "bottom";
};
/** پنجره فقط هنگام باز بودن نصب می‌شود. در فرم‌های حساس خروج با کلیک بیرون پیش‌فرض غیرفعال است. */
export function Modal({
  title,
  description,
  close,
  children,
  footer,
  size = "md",
  dismissible = false,
  drawer,
  placement = "left",
}: DialogProps) {
  // در فرم‌های شرطی، دکمهٔ بازکننده بیرون درخت Dialog است. پس از لغو یا ذخیره،
  // اگر دکمه هنوز در سند باشد فوکوس را به همان نقطه بازمی‌گردانیم.
  const [opener] = useState(() =>
    typeof document === "undefined" ? null : document.activeElement,
  );
  return (
    <D.Root
      defaultOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <D.Portal>
        <D.Overlay className="rz-overlay" />
        <D.Content
          className="rz-modal"
          data-size={size}
          data-drawer={drawer}
          data-placement={drawer ? placement : undefined}
          onCloseAutoFocus={(event) => {
            if (opener instanceof HTMLElement && opener.isConnected) {
              event.preventDefault();
              opener.focus();
            }
          }}
          onPointerDownOutside={(e) => {
            if (!dismissible) e.preventDefault();
          }}
          {...(!description ? { "aria-describedby": undefined } : {})}
        >
          <header>
            <D.Title>{title}</D.Title>
            <D.Close asChild>
              <IconButton label="بستن" icon={<X />} />
            </D.Close>
          </header>
          {description && <D.Description>{description}</D.Description>}
          {children}
          {footer && <footer className="mt-4 flex gap-2">{footer}</footer>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export function Drawer(props: DialogProps) {
  return <Modal {...props} drawer />;
}
export function ConfirmDialog({
  trigger,
  title,
  description,
  onConfirm,
  confirmText = "حذف",
  cancelText = "انصراف",
  danger = true,
}: {
  trigger: ReactElement;
  title: string;
  description: string;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}) {
  return (
    <A.Root>
      <A.Trigger asChild>{trigger}</A.Trigger>
      <A.Portal>
        <A.Overlay className="rz-overlay" />
        <A.Content className="rz-modal">
          <A.Title>{title}</A.Title>
          <A.Description className="my-4">{description}</A.Description>
          <div className="flex gap-2">
            <A.Cancel asChild>
              <Button variant="outline">{cancelText}</Button>
            </A.Cancel>
            <A.Action asChild>
              <Button tone={danger ? "danger" : "brand"} onClick={onConfirm}>
                {confirmText}
              </Button>
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
type Floating = {
  trigger: ReactElement;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
};
export function Tooltip({ trigger, children, side }: Floating) {
  return (
    <T.Root>
      <T.Trigger asChild>{trigger}</T.Trigger>
      <T.Portal>
        <T.Content className="rz-float" sideOffset={6} side={side}>
          {children}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
export function Popover({
  mode = "click",
  trigger,
  children,
  side,
  label,
}: Floating & { label: string; mode?: "click" | "hover" }) {
  if (mode === "hover")
    return (
      <H.Root openDelay={160}>
        <H.Trigger asChild>{trigger}</H.Trigger>
        <H.Portal>
          <H.Content
            aria-label={label}
            side={side}
            sideOffset={6}
            collisionPadding={8}
            className="rz-float"
          >
            {children}
          </H.Content>
        </H.Portal>
      </H.Root>
    );
  return (
    <P.Root>
      <P.Trigger asChild>{trigger}</P.Trigger>
      <P.Portal>
        <P.Content
          aria-label={label}
          side={side}
          sideOffset={6}
          collisionPadding={10}
          className="rz-float"
        >
          {children}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
export function DropdownMenu({
  trigger,
  items,
}: {
  trigger: ReactElement;
  items: {
    label: string;
    icon?: ReactNode;
    disabled?: boolean;
    onSelect: () => void;
  }[];
}) {
  return (
    <M.Root>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content className="rz-float" collisionPadding={8} sideOffset={5}>
          {items.map((i) => (
            <M.Item key={i.label} disabled={i.disabled} onSelect={i.onSelect}>
              {i.icon}
              {i.label}
            </M.Item>
          ))}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
export type Panel = {
  icon?: ReactNode;
  id: string;
  title: string;
  content: ReactNode;
  disabled?: boolean;
};
export function Tabs({
  label,
  items,
  value,
  defaultValue,
  onChange,
}: {
  label: string;
  items: Panel[];
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <B.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.id}
      onValueChange={onChange}
    >
      <B.List aria-label={label} className="rz-tabs">
        {items.map((i) => (
          <B.Trigger key={i.id} value={i.id} disabled={i.disabled}>
            {i.icon && (
              <span className="rx-tab-icon" aria-hidden>
                {i.icon}
              </span>
            )}
            {i.title}
          </B.Trigger>
        ))}
      </B.List>
      {items.map((i) => (
        <B.Content key={i.id} value={i.id} className="py-4">
          {i.content}
        </B.Content>
      ))}
    </B.Root>
  );
}
export function Accordion({
  items,
  defaultValue,
}: {
  items: Panel[];
  defaultValue?: string[];
}) {
  return (
    <F.Root type="multiple" defaultValue={defaultValue}>
      {items.map((i) => (
        <F.Item key={i.id} value={i.id} disabled={i.disabled}>
          <F.Header>
            <F.Trigger className="rz-summary">{i.title}</F.Trigger>
          </F.Header>
          <F.Content className="p-3">{i.content}</F.Content>
        </F.Item>
      ))}
    </F.Root>
  );
}
