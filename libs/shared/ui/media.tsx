import { useEffect, useRef, useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { GroupedVirtuoso, Virtuoso } from "react-virtuoso";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton, Button } from "./actions";
import { FileDropzone } from "./advanced";
import { Alert, EmptyState } from "./display";
export function QRCode({
  value,
  size = 164,
  color = "#17152f",
  background = "#ffffff",
  logo,
}: {
  value: string;
  size?: number;
  color?: string;
  background?: string;
  logo?: string;
}) {
  if (!value || new TextEncoder().encode(value).length > 1200)
    return <p>متن باید بین ۱ تا ۱۲۰۰ بایت باشد.</p>;
  return (
    <QRCodeSVG
      value={value}
      size={size}
      fgColor={color}
      bgColor={background}
      level="H"
      marginSize={4}
      title="کد QR"
      className="rx-qr"
      style={{ width: size, height: "auto" }}
      imageSettings={
        logo
          ? {
              src: logo,
              width: Math.floor(size * 0.18),
              height: Math.floor(size * 0.18),
              excavate: true,
            }
          : undefined
      }
    />
  );
}
export function Carousel({
  slides,
  label,
}: {
  slides: readonly ReactNode[];
  label: string;
}) {
  const [index, set] = useState(0);
  if (!slides.length) return <EmptyState title="اسلایدی نیست" />;
  const active = index % slides.length;
  return (
    <div role="region" aria-label={label}>
      <div aria-live="polite">{slides[active]}</div>
      <div className="bar">
        <IconButton
          label="اسلاید قبلی"
          icon={<ChevronRight />}
          onClick={() => set((active + slides.length - 1) % slides.length)}
        />
        {(active + 1).toLocaleString("fa")} /{" "}
        {slides.length.toLocaleString("fa")}
        <IconButton
          label="اسلاید بعدی"
          icon={<ChevronLeft />}
          onClick={() => set((active + 1) % slides.length)}
        />
      </div>
    </div>
  );
}
/** برای حفظ موقعیت، والد آرایه‌ها را با کلیدهای پایدار ارائه می‌کند. فقط سطرهای نزدیک به دید کاربر رندر می‌شوند. */
export function Listy<T>({
  groups,
  renderItem,
  rowKey,
  height = 280,
}: {
  groups: readonly { label: string; items: readonly T[] }[];
  renderItem: (item: T) => ReactNode;
  rowKey: (item: T) => string | number;
  height?: number;
}) {
  const visible = groups.filter((g) => g.items.length),
    items = visible.flatMap((g) => g.items);
  if (!items.length) return <EmptyState title="فهرست خالی است" />;
  const props = {
    style: { height },
    itemContent: (i: number) => renderItem(items[i]),
    computeItemKey: (i: number) => rowKey(items[i]),
  };
  return visible.length === 1 && !visible[0].label ? (
    <Virtuoso {...props} totalCount={items.length} />
  ) : (
    <GroupedVirtuoso
      {...props}
      computeItemKey={(i) => i}
      groupCounts={visible.map((g) => g.items.length)}
      groupContent={(i) => <div className="rx-group">{visible[i].label}</div>}
    />
  );
}
export type UploadRequest = (file: File, signal: AbortSignal) => Promise<void>;
/** مقصد ارسال فقط در فیچر تعریف می‌شود. بدون تابع ارسال، فایل‌ها در مرورگر باقی می‌مانند. */
export function Upload({
  request,
  maxBytes,
  multiple = true,
}: {
  request?: UploadRequest;
  maxBytes?: number;
  multiple?: boolean;
}) {
  const [queue, set] = useState<File[]>([]),
    [done, count] = useState(0),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  const ref = useRef<AbortController | null>(null);
  useEffect(() => () => ref.current?.abort(), []);
  async function send() {
    if (!request || busy) return;
    const ctrl = new AbortController();
    ref.current = ctrl;
    wait(true);
    fail(false);
    try {
      for (let i = done; i < queue.length; i++) {
        await request(queue[i], ctrl.signal);
        if (ctrl.signal.aborted) return;
        count(i + 1);
      }
    } catch {
      if (!ctrl.signal.aborted) fail(true);
    } finally {
      if (ref.current === ctrl) wait(false);
    }
  }
  return (
    <div className="grid gap-2">
      <FileDropzone
        label="انتخاب فایل"
        multiple={multiple}
        disabled={busy}
        maxBytes={maxBytes}
        onFiles={(files) => {
          set(files);
          count(0);
          fail(false);
        }}
      />
      {queue.map((f, i) => (
        <small key={i}>
          {i < done ? "✓ " : ""}
          {f.name} · {f.size.toLocaleString("fa")} بایت
        </small>
      ))}
      {error && <Alert tone="danger">ارسال فایل ناموفق بود.</Alert>}
      {request && queue.length > done && (
        <Button busy={busy} onClick={send}>
          {error ? "تلاش دوباره" : "ارسال فایل"}
        </Button>
      )}
      {busy && (
        <Button
          onClick={() => {
            ref.current?.abort();
            ref.current = null;
            wait(false);
          }}
        >
          لغو ارسال
        </Button>
      )}
      {!!queue.length && !busy && (
        <Button
          variant="ghost"
          onClick={() => {
            set([]);
            fail(false);
            count(0);
          }}
        >
          پاک کردن فهرست
        </Button>
      )}
    </div>
  );
}
