import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Camera, Check, ImagePlus, ZoomIn, X, ArrowRight } from "lucide-react";
import { crop, start, type Position } from "./crop";
import "./upload.css";
type Props = {
  onUpload: (blob: Blob) => Promise<void>;
  sizes?: number[];
  label?: string;
};
const defaults = [256, 512, 768, 1024];
export function ImageUploader({
  onUpload,
  sizes = defaults,
  label = "تغییر عکس",
}: Props) {
  const input = useRef<HTMLInputElement>(null),
    modal = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<
    { id: number; x: number; y: number; pos: Position } | undefined
  >(undefined);
  const [image, setImage] = useState<ImageBitmap>(),
    [pos, move] = useState(start),
    [size, resize] = useState(sizes.includes(512) ? 512 : sizes[0]);
  const [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [review, show] = useState<{ blob: Blob; url: string }>();
  useEffect(() => () => image?.close(), [image]);
  useEffect(
    () => () => {
      if (review) URL.revokeObjectURL(review.url);
    },
    [review],
  );
  useLayoutEffect(() => {
    if (!image || !canvas.current) return;
    const { left, top, size: side } = crop(image.width, image.height, pos);
    const context = canvas.current.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, size, size);
    context.drawImage(image, left, top, side, side, 0, 0, size, size);
    if (!modal.current?.open) modal.current?.showModal();
  }, [image, size, pos, review]);
  function close() {
    modal.current?.close();
    setImage(undefined);
    show(undefined);
    warn("");
    drag.current = undefined;
  }
  async function load(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    warn("");
    if (
      !["image/jpeg", "image/webp", "image/png"].includes(f.type) ||
      f.size > 10 * 1024 * 1024
    ) {
      warn("تصویر JPG، PNG یا WebP تا ۱۰ مگابایت انتخاب کنید.");
      return;
    }
    wait(true);
    try {
      const img = await createImageBitmap(f, {
        imageOrientation: "from-image",
      });
      if (
        img.width * img.height > 32000000 ||
        Math.min(img.width, img.height) < 128
      ) {
        img.close();
        warn("حداقل ضلع ۱۲۸ پیکسل و حداکثر مساحت ۳۲ مگاپیکسل است.");
        return;
      }
      move(start);
      setImage(img);
    } catch {
      warn("خواندن تصویر ممکن نشد.");
    } finally {
      wait(false);
    }
  }
  async function confirm() {
    wait(true);
    warn("");
    try {
      if (!review) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.current!.toBlob(resolve, "image/jpeg", 0.92),
        );
        if (!blob || blob.size > 2097152)
          throw Error("لطفاً خروجی کوچک‌تری انتخاب کنید.");
        show({ blob, url: URL.createObjectURL(blob) });
      } else {
        await onUpload(review.blob);
        close();
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : "ارسال انجام نشد.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="uploader">
      <input
        hidden
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={load}
      />
      <button
        className="primary"
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Camera />
        {label}
      </button>
      {!image && error && <p role="alert">{error}</p>}
      <dialog
        className="cropDialog"
        aria-label="برش و تغییر اندازه"
        ref={modal}
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) close();
        }}
      >
        <div className="flex items-center justify-between">
          <h2>{review ? "تأیید نهایی تصویر" : "برش و تغییر اندازه"}</h2>
          <button
            type="button"
            disabled={busy}
            aria-label="بستن"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {image && (
          <>
            <p>
              {review
                ? "فقط تصویر زیر به سرور ارسال می‌شود."
                : "تصویر را بکشید و با لغزنده بزرگ‌نمایی کنید."}
            </p>
            {review ? (
              <div className="cropReview">
                <img src={review.url} alt="پیش‌نمایش برش نهایی" />
                <p dir="ltr">
                  {size} × {size} px · {Math.ceil(review.blob.size / 1024)} KB
                </p>
              </div>
            ) : (
              <>
                <div className="cropSquare">
                  <canvas
                    ref={canvas}
                    width={size}
                    height={size}
                    tabIndex={0}
                    aria-label="جابجایی تصویر با کشیدن یا کلیدهای جهت"
                    onPointerDown={(e) => {
                      if (!e.isPrimary || e.button !== 0) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drag.current = {
                        id: e.pointerId,
                        x: e.clientX,
                        y: e.clientY,
                        pos,
                      };
                    }}
                    onPointerMove={(e) => {
                      const d = drag.current;
                      if (!d || d.id !== e.pointerId) return;
                      const ratio =
                        crop(image.width, image.height, d.pos).size /
                        e.currentTarget.clientWidth;
                      move(
                        crop(image.width, image.height, {
                          ...d.pos,
                          x: d.pos.x + (e.clientX - d.x) * ratio,
                          y: d.pos.y + (e.clientY - d.y) * ratio,
                        }),
                      );
                    }}
                    onLostPointerCapture={() => (drag.current = undefined)}
                    onKeyDown={(e) => {
                      if (
                        ![
                          "ArrowLeft",
                          "ArrowUp",
                          "ArrowDown",
                          "ArrowRight",
                        ].includes(e.key)
                      )
                        return;
                      e.preventDefault();
                      const step = Math.min(image.width, image.height) / 50;
                      move(
                        crop(image.width, image.height, {
                          ...pos,
                          x:
                            pos.x +
                            step *
                              (Number(e.key === "ArrowRight") -
                                Number(e.key === "ArrowLeft")),
                          y:
                            pos.y +
                            step *
                              (Number(e.key === "ArrowDown") -
                                Number(e.key === "ArrowUp")),
                        }),
                      );
                    }}
                  />
                </div>
                <label>
                  <ZoomIn />
                  بزرگ‌نمایی
                  <input
                    type="range"
                    dir="ltr"
                    min="1"
                    max="5"
                    step=".05"
                    value={pos.zoom}
                    onChange={(e) =>
                      move(
                        crop(image.width, image.height, {
                          ...pos,
                          zoom: +e.target.value,
                        }),
                      )
                    }
                  />
                </label>
                <div className="flex justify-between gap-2">
                  <select
                    aria-label="اندازه خروجی"
                    value={size}
                    onChange={(e) => resize(+e.target.value)}
                  >
                    {sizes.map((n) => (
                      <option key={n} value={n}>
                        {n} × {n} px
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => move(start)}>
                    بازنشانی
                  </button>
                </div>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="flex gap-2 mt-4">
              {review && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    show(undefined);
                    warn("");
                  }}
                >
                  <ArrowRight />
                  ویرایش
                </button>
              )}
              <button
                type="button"
                className="primary grow"
                disabled={busy}
                onClick={confirm}
              >
                {review ? <Check /> : <ImagePlus />}
                {busy
                  ? "در حال پردازش…"
                  : review
                    ? "تأیید و ارسال"
                    : "مشاهده نتیجه"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
