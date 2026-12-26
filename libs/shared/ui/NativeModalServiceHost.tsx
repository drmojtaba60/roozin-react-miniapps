import {
  Component,
  Suspense,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { NativeModal } from "./NativeModal";
import { nativeModalStore } from "./NativeModalService";

class ModalBoundary extends Component<{
  children: ReactNode;
  cancel: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.cancel();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const colors = {
  brand: "!bg-violet-700 hover:!bg-violet-800",
  danger: "!bg-rose-700 hover:!bg-rose-800",
  success: "!bg-emerald-700 hover:!bg-emerald-800",
};
export function NativeModalServiceHost() {
  const entry = useSyncExternalStore(
    nativeModalStore.subscribe,
    nativeModalStore.current,
    () => undefined,
  );
  if (!entry) return null;
  const { id, title, options, confirm, cancel, content } = entry;
  const {
    okText = "تأیید",
    cancelText = "لغو",
    tone = "brand",
    initialFocus = confirm ? "cancel" : "content",
    ...props
  } = options;
  return (
    <ModalBoundary key={id} cancel={cancel}>
      <NativeModal
        {...props}
        title={title}
        tone={tone}
        initialFocus={initialFocus}
        close={cancel}
        footer={
          confirm && (
            <>
              <button
                type="button"
                className="!px-5 border border-(--rz-border) bg-(--surface)"
                data-focus="cancel"
                onClick={cancel}
              >
                {cancelText}
              </button>
              <button
                type="button"
                className={`!px-5 !text-white ${colors[tone]}`}
                data-focus="primary"
                onClick={confirm}
              >
                {okText}
              </button>
            </>
          )
        }
      >
        <Suspense fallback={<div role="status">در حال بارگذاری…</div>}>
          {typeof content === "string" ? (
            <div className="whitespace-pre-wrap leading-8">{content}</div>
          ) : (
            content
          )}
        </Suspense>
      </NativeModal>
    </ModalBoundary>
  );
}
