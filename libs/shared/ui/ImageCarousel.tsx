import useEmblaCarousel from "embla-carousel-react";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, ImageOff } from "lucide-react";
import "./image-carousel.css";

export type ImageSlide = {
  id: string;
  src: string;
  alt: string;
  title?: string;
  caption?: string;
  thumbnail?: string;
  position?: string;
};
export type ImageCarouselProps = {
  slides: readonly ImageSlide[];
  label: string;
  autoplay?: boolean;
  interval?: number;
  loop?: boolean;
  thumbnails?: boolean;
  onSlideChange?: (index: number) => void;
};

function Picture({
  slide,
  small = false,
  first = false,
}: {
  slide: ImageSlide;
  small?: boolean;
  first?: boolean;
}) {
  const [failed, fail] = useState("");
  const src = small && slide.thumbnail && !failed ? slide.thumbnail : slide.src;
  if ((failed && failed === slide.src) || !src)
    return (
      <span role="img" aria-label={slide.alt} className="ic-missing">
        <ImageOff />
        {!small && "تصویر در دسترس نیست"}
      </span>
    );
  return (
    <img
      src={src}
      alt={small ? "" : slide.alt}
      draggable={false}
      loading={first ? "eager" : "lazy"}
      style={{ objectPosition: slide.position }}
      onError={() => fail(src)}
    />
  );
}

export function ImageCarousel({
  slides,
  label,
  autoplay = false,
  interval = 5500,
  loop = true,
  thumbnails = true,
  onSlideChange,
}: ImageCarouselProps) {
  const [ref, api] = useEmblaCarousel({
    direction: "rtl",
    loop,
    align: "start",
  });
  const [index, setIndex] = useState(0);
  const [playing, play] = useState(
    () =>
      autoplay &&
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hover, setHover] = useState(false);
  const [visible, setVisible] = useState(true);
  const many = slides.length > 1;
  const active = Math.min(index, slides.length - 1);
  const jump = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!api) return;
    const sync = () => setIndex(api.selectedScrollSnap());
    const stop = () => play(false);
    sync();
    api.on("select", sync).on("reInit", sync).on("pointerDown", stop);
    return () => {
      api.off("select", sync).off("reInit", sync).off("pointerDown", stop);
    };
  }, [api]);
  useEffect(() => {
    if (api && active >= 0) onSlideChange?.(active);
  }, [api, active, onSlideChange]);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (!api || !playing || hover || !visible || !many) return;
    if (!api.canScrollNext()) {
      play(false);
      return;
    }
    const timer = window.setTimeout(
      () => api.scrollNext(jump()),
      Math.max(2000, interval),
    );
    return () => window.clearTimeout(timer);
  }, [
    api,
    playing,
    hover,
    visible,
    many,
    interval,
    active,
    loop,
    slides.length,
  ]);

  if (!slides.length) return <p>تصویری برای نمایش نیست.</p>;
  function navigate(position: number) {
    play(false);
    api?.scrollTo(position, jump());
  }
  return (
    <div
      dir="rtl"
      className="rz-images"
      role="region"
      aria-label={label}
      aria-roledescription="کاروسل تصاویر"

      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) play(false);
      }}
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowLeft") navigate(active + 1);
        else if (e.key === "ArrowRight") navigate(active - 1);
        else if (e.key === "Home") navigate(0);
        else if (e.key === "End") navigate(slides.length - 1);
        else return;
        e.preventDefault();
      }}
    >
      <div className="ic-stage">
        <div
          ref={ref}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          className="ic-window"
          tabIndex={many ? 0 : undefined}
          aria-label={label}
        >
          <div className="ic-strip">
            {slides.map((slide, i) => (
              <div
                className="ic-frame"
                key={slide.id}
                aria-hidden={i !== active}
              >
                <Picture slide={slide} first={i === 0} />
                <div className="ic-caption">
                  {slide.title && <strong>{slide.title}</strong>}
                  {slide.caption && <span>{slide.caption}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
        {many && (
          <>
            <span className="ic-count" aria-live={playing ? "off" : "polite"}>
              {(active + 1).toLocaleString("fa")} از{" "}
              {slides.length.toLocaleString("fa")}
            </span>
            <div className="ic-controls">
              <button
                type="button"
                aria-label="تصویر قبلی"
                disabled={!loop && active === 0}
                onClick={() => navigate(active - 1)}
              >
                <ChevronRight />
              </button>
              <button
                type="button"
                aria-label={playing ? "توقف پخش" : "پخش خودکار"}
                onClick={() => {
                  if (!playing && !api?.canScrollNext()) api?.scrollTo(0, true);
                  play(!playing);
                }}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <button
                type="button"
                aria-label="تصویر بعدی"
                disabled={!loop && active === slides.length - 1}
                onClick={() => navigate(active + 1)}
              >
                <ChevronLeft />
              </button>
            </div>
          </>
        )}
      </div>
      {many && (
        <div className="ic-picker" data-thumbs={thumbnails}>
          {slides.map((slide, i) => (
            <button
              type="button"
              key={slide.id}
              aria-current={i === active ? "true" : undefined}
              aria-label={`نمایش تصویر ${i + 1}، ${slide.title || slide.alt}`}
              onClick={() => navigate(i)}
            >
              {thumbnails && <Picture slide={slide} small />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
