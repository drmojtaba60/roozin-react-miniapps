import { lazy, Suspense } from "react";
import { useStore } from "zustand";
import { modalQueue } from "./ModalService";
import { Button } from "./actions";
import { ErrorBoundary } from "./advanced";
import { Spinner } from "./display";

const Modal = lazy(() =>
  import("./overlays").then(({ Modal }) => ({ default: Modal })),
);

export function ModalServiceHost() {
  const request = useStore(modalQueue, (queue) => queue[0]);
  if (!request) return null;
  const { id, title, content, confirm, cancel, options } = request;
  const { okText = "تأیید", cancelText = "لغو", ...dialog } = options;
  return (
    <ErrorBoundary key={id} onError={cancel}>
      <Suspense fallback={<Spinner />}>
        <Modal
          {...dialog}
          title={title}
          close={cancel}
          footer={
            confirm && (
              <>
                <Button onClick={confirm}>{okText}</Button>
                <Button variant="outline" onClick={cancel}>
                  {cancelText}
                </Button>
              </>
            )
          }
        >
          {typeof content === "string" ? <p>{content}</p> : content}
        </Modal>
      </Suspense>
    </ErrorBoundary>
  );
}
