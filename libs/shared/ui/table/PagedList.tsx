import { useEffect, useState, type ReactNode } from "react";
import { Pagination } from "../navigation";
import { Button } from "../actions";
import { Spinner, EmptyState, Alert } from "../display";
export type LoadPage<T> = (params: {
  page: number;
  pageSize: number;
  signal: AbortSignal;
}) => Promise<{ items: readonly T[]; total: number }>;
/** دریافت صفحه از منبع بیرونی. پاسخ درخواست لغوشده حتی در صورت بی‌توجهی منبع به signal کنار گذاشته می‌شود. */
export function PagedList<T>({
  loadPage,
  pageSize = 10,
  children,
}: {
  loadPage: LoadPage<T>;
  pageSize?: number;
  children: (items: readonly T[]) => ReactNode;
}) {
  const [page, move] = useState(1),
    [retry, refresh] = useState(0);
  const [data, set] = useState<{
    items: readonly T[];
    total: number;
    error?: boolean;
  }>();
  const limit = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  useEffect(() => {
    const controller = new AbortController(),
      signal = controller.signal;
    set(undefined);
    async function run() {
      try {
        const result = await loadPage({ page, pageSize: limit, signal });
        if (signal.aborted) return;
        const last = Math.max(1, Math.ceil(result.total / limit));
        if (page > last) move(last);
        else set(result);
      } catch {
        if (!signal.aborted) set({ items: [], total: 0, error: true });
      }
    }
    void run();
    return () => controller.abort();
  }, [page, limit, loadPage, retry]);
  if (!data) return <Spinner />;
  if (data.error)
    return (
      <Alert
        tone="danger"
        action={
          <Button onClick={() => refresh((n) => n + 1)}>تلاش دوباره</Button>
        }
      >
        دریافت اطلاعات ناموفق بود.
      </Alert>
    );
  return (
    <>
      {data.items.length ? (
        children(data.items)
      ) : (
        <EmptyState title="موردی پیدا نشد" />
      )}
      {data.total > limit && (
        <Pagination
          page={page}
          pages={Math.ceil(data.total / limit)}
          onChange={move}
        />
      )}
    </>
  );
}
