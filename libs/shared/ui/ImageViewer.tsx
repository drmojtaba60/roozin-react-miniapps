import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  ImageOff,
  ZoomIn,
} from "lucide-react";
import { NativeModal } from "./NativeModal";
import { Skeleton } from "./Skeleton";
import { slideIndex } from "./nativeCarouselModel";
import { fitZoom } from "./zoomModel";

export type ViewerImage = {
  src: string;
  alt: string;
  title?: string;
  thumbnail?: string;
};
export type ImageViewerProps = {
  images: readonly ViewerImage[];
  label?: string;
  onChange?: (index: number) => void;
};
const number = (n: number) => n.toLocaleString("fa-IR");
const control =
  "grid size-10 place-items-center rounded-full bg-slate-500/10 hover:bg-indigo-500/20 disabled:opacity-35";

function Photo({ src, alt }: { src: string; alt: string }) {
  const [state, set] = useState("loading");
  if (state === "error")
    return (
      <span
        role="img"
        aria-label={"تصویر در دسترس نیست " + alt}
        className="grid size-full place-items-center bg-slate-500/10"
      >
        <ImageOff />
      </span>
    );
  return (
    <>
      {state === "loading" && (
        <Skeleton height="100%" className="absolute inset-0" />
      )}
      <img
        draggable={false}
        src={src}
        alt={alt}
        onLoad={() => set("ready")}
        onError={() => set("error")}
        className={
          "size-full " +
          (state === "loading" ? "opacity-0 " : "") +
          "object-cover"
        }
      />
    </>
  );
}
function ZoomView({
  image,
  move,
  multiple,
}: {
  image: ViewerImage;
  move: (step: number) => void;
  multiple: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const [view, set] = useState({ zoom: 1, x: 0, y: 0 });
  const [state, status] = useState("loading");
  const { zoom, x, y } = view;
  function update(scale: number, dx = x, dy = y) {
    const img = photo.current;
    if (img) set(fitZoom(scale, dx, dy, img.clientWidth, img.clientHeight));
  }
  useEffect(() => {
    const el = frame.current!;
    const resize = new ResizeObserver(() => set({ zoom: 1, x: 0, y: 0 }));
    resize.observe(el);
    function wheel(e: WheelEvent) {
      if (!e.deltaY || e.ctrlKey || !photo.current?.naturalWidth) return;
      e.preventDefault();
      const img = photo.current;
      set((v) =>
        fitZoom(
          v.zoom - Math.sign(e.deltaY) * 0.25,
          v.x,
          v.y,
          img.clientWidth,
          img.clientHeight,
        ),
      );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, []);
  return (
    <>
      <div
        ref={frame}
        className="relative grid h-[min(52dvh,540px)] place-items-center overflow-hidden rounded-2xl bg-slate-950 text-white select-none"
        style={{
          touchAction: zoom > 1 ? "none" : "pan-y",
          cursor: zoom > 1 ? "grab" : "zoom-in",
        }}
        onDoubleClick={() => update(zoom === 1 ? 2 : 1)}
        onPointerDown={(e) => {
          if (zoom === 1 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            x: e.clientX - x,
            y: e.clientY - y,
          };
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id === e.pointerId)
            update(zoom, e.clientX - d.x, e.clientY - d.y);
        }}
      >
        {state === "loading" && (
          <Skeleton className="absolute inset-0" height="100%" />
        )}
        {state === "error" ? (
          <p role="alert">تصویر در دسترس نیست</p>
        ) : (
          <img
            ref={photo}
            src={image.src}
            alt={image.alt}
            draggable={false}
            onLoad={() => status("ready")}
            onError={() => status("error")}
            className="absolute max-h-full max-w-full"
            style={{
              transform:
                "translate(" + x + "px," + y + "px) scale(" + zoom + ")",
            }}
          />
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-1">
        {multiple && (
          <button
            className={control}
            aria-label="تصویر قبلی"
            onClick={() => move(-1)}
          >
            <ChevronRight />
          </button>
        )}
        <button
          className={control}
          aria-label="کوچک‌نمایی"
          disabled={zoom === 1}
          onClick={() => update(zoom - 0.5)}
        >
          <Minus />
        </button>
        <output dir="ltr">{number(zoom * 100)}٪</output>
        <button
          className={control}
          aria-label="بزرگ‌نمایی"
          disabled={zoom === 5 || state !== "ready"}
          onClick={() => update(zoom + 0.5)}
        >
          <Plus />
        </button>
        <button
          className={control}
          aria-label="بازنشانی زوم"
          disabled={zoom === 1}
          onClick={() => update(1)}
        >
          <RotateCcw />
        </button>
        {multiple && (
          <button
            className={control}
            aria-label="تصویر بعدی"
            onClick={() => move(1)}
          >
            <ChevronLeft />
          </button>
        )}
      </div>
    </>
  );
}
export function ImageViewer({
  images,
  label = "نمایش تصاویر",
  onChange,
}: ImageViewerProps) {
  const [active, select] = useState<string>();
  const i = images.findIndex((item) => item.src === active);
  const current = images[i];
  function open(index: number) {
    select(images[index].src);
    onChange?.(index);
  }
  function move(step: number) {
    open(slideIndex(i + step, images.length, true));
  }
  useEffect(() => {
    if (i < 0) {
      select(undefined);
      return;
    }
    function key(e: KeyboardEvent) {
      if (
        images.length > 1 &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight")
      ) {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? 1 : -1);
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  if (!images.length) return <p>تصویری برای نمایش وجود ندارد.</p>;
  return (
    <section
      aria-label={label}
      className="grid grid-cols-2 gap-3 md:grid-cols-4"
    >
      {images.map((image, index) => (
        <button
          type="button"
          className="group relative aspect-square overflow-hidden rounded-2xl text-white"
          key={image.src}
          aria-label={"نمایش " + (image.title || image.alt)}
          onClick={() => open(index)}
        >
          <Photo
            key={image.thumbnail || image.src}
            src={image.thumbnail || image.src}
            alt={image.alt}
          />
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-linear-to-t from-black/85 to-transparent px-3 pt-10 pb-3 text-sm font-bold">
            {image.title || image.alt}
            <ZoomIn
              className="shrink-0 transition-transform group-hover:scale-110"
              size={20}
            />
          </span>
        </button>
      ))}
      {current && (
        <NativeModal
          size="xl"
          title={
            (current.title || current.alt) +
            " · " +
            number(i + 1) +
            " از " +
            number(images.length)
          }
          close={() => select(undefined)}
        >
          <ZoomView
            key={current.src}
            image={current}
            move={move}
            multiple={images.length > 1}
          />
        </NativeModal>
      )}
    </section>
  );
}
