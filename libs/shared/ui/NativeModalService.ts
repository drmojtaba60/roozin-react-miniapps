import { createElement, type ComponentType, type ReactElement } from "react";
import type { NativeModalProps } from "./NativeModal";

export type NativeModalResult<T> =
  { ok: true; data: T } | { ok: false; data: undefined };
export type NativeModalContentProps<P, R = P> = {
  payload: P;
  ok: (data: R) => void;
  cancel: () => void;
};
export type NativeModalOptions = Omit<
  NativeModalProps,
  "title" | "children" | "footer" | "close"
> & {
  okText?: string;
  cancelText?: string;
  signal?: AbortSignal;
};

type Entry = {
  id: number;
  title: string;
  options: Omit<NativeModalOptions, "signal">;
  content: string | ReactElement;
  confirm?: () => void;
  cancel: () => void;
};
const listeners = new Set<() => void>();
const queue: Entry[] = [];
let sequence = 0;
function emit() {
  listeners.forEach((listener) => listener());
}

export const nativeModalStore = {
  current: () => queue[0] as Entry | undefined,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

function open<P = undefined>(
  title: string,
  content: string,
  payload?: P,
  options?: NativeModalOptions,
): Promise<NativeModalResult<P>>;
function open<P, R = P>(
  title: string,
  content: ComponentType<NativeModalContentProps<P, R>>,
  payload: P,
  options?: NativeModalOptions,
): Promise<NativeModalResult<R>>;
function open<P, R>(
  title: string,
  content: string | ComponentType<NativeModalContentProps<P, R>>,
  payload: P,
  { signal, ...options }: NativeModalOptions = {},
): Promise<NativeModalResult<P | R>> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve({ ok: false, data: undefined });
      return;
    }
    const id = ++sequence;
    // لغو درخواست در انتظار نباید پنجرهٔ فعال را ببندد.
    function finish(result: NativeModalResult<P | R>) {
      const index = queue.findIndex((entry) => entry.id === id);
      if (index < 0 || (result.ok && index !== 0)) return;
      queue.splice(index, 1);
      signal?.removeEventListener("abort", cancel);
      resolve(result);
      if (index === 0) emit();
    }
    const cancel = () => finish({ ok: false, data: undefined });
    const ok = (data: R) => finish({ ok: true, data });
    const entry: Entry = {
      id,
      title,
      options,
      cancel,
      ...(typeof content === "string"
        ? { content, confirm: () => finish({ ok: true, data: payload }) }
        : { content: createElement(content, { payload, ok, cancel }) }),
    };
    queue.push(entry);
    signal?.addEventListener("abort", cancel, { once: true });
    if (queue.length === 1) emit();
  });
}

export const NativeModalService = {
  open,
  cancelCurrent() {
    queue[0]?.cancel();
  },
  cancelAll() {
    [...queue].reverse().forEach((entry) => entry.cancel());
  },
};
