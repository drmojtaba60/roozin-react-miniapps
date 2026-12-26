import { createElement, type ComponentType, type ReactElement } from "react";
import { createStore } from "zustand/vanilla";
import type { DialogProps } from "./overlays";

export type ModalResult<T> =
  { ok: true; data: T } | { ok: false; data: undefined };

export type ModalContentProps<P, R = P> = {
  payload: P;
  ok: (data: R) => void;
  cancel: () => void;
};

export type ModalOptions = Pick<
  DialogProps,
  "size" | "description" | "dismissible" | "drawer" | "placement"
> & { okText?: string; cancelText?: string };

type Request = {
  id: number;
  title: string;
  options: ModalOptions;
  content: string | ReactElement;
  confirm?: () => void;
  cancel: () => void;
};

export const modalQueue = createStore<readonly Request[]>(() => []);
let nextId = 0;

function open<P = undefined>(
  title: string,
  content: string,
  payload?: P,
  options?: ModalOptions,
): Promise<ModalResult<P>>;
function open<P, R = P>(
  title: string,
  content: ComponentType<ModalContentProps<P, R>>,
  payload: P,
  options?: ModalOptions,
): Promise<ModalResult<R>>;
function open<P, R>(
  title: string,
  content: string | ComponentType<ModalContentProps<P, R>>,
  payload: P,
  options: ModalOptions = {},
): Promise<ModalResult<P | R>> {
  return new Promise((resolve) => {
    const id = ++nextId;
    // پاسخ دیرهنگام یک پنجره نباید پنجرهٔ بعدی را ببندد.
    function finish(result: ModalResult<P | R>) {
      const queue = modalQueue.getState();
      if (queue[0]?.id !== id) return;
      modalQueue.setState(queue.slice(1), true);
      resolve(result);
    }
    const cancel = () => finish({ ok: false, data: undefined });
    const ok = (data: R) => finish({ ok: true, data });
    const request: Request = {
      id,
      title,
      options,
      cancel,
      ...(typeof content === "string"
        ? { content, confirm: () => finish({ ok: true, data: payload }) }
        : { content: createElement(content, { payload, ok, cancel }) }),
    };
    modalQueue.setState((queue) => [...queue, request], true);
  });
}

export const ModalService = { open };
