"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ShopifyImage, ProductVideo } from "@/lib/shopify";
import { ChevronLeft, ChevronRight, ZoomIn, X, Play } from "lucide-react";
import { useProductMedia } from "@/components/ProductMediaSync";

// Round play badge shared by the main slide and the thumbnails.
function PlayBadge({ size }: { size: "lg" | "sm" }) {
  const box = size === "lg" ? "h-16 w-16" : "h-6 w-6";
  const icon = size === "lg" ? "h-7 w-7 translate-x-0.5" : "h-3 w-3 translate-x-px";
  return (
    <span className={`flex ${box} items-center justify-center rounded-full bg-white/85 text-[#8B1A1A] shadow-md backdrop-blur-sm`}>
      <Play className={`${icon} fill-current`} aria-hidden="true" />
    </span>
  );
}

// Video slide: shows Shopify's thumbnail + play button. The <video> element,
// and so the video file itself, is only created once the shopper taps play.
function VideoSlide({
  video,
  sizes,
  playing,
  onPlay,
}: {
  video: ProductVideo;
  sizes: string;
  playing: boolean;
  onPlay: () => void;
}) {
  if (playing) {
    return (
      <video
        src={video.url}
        poster={video.poster?.url}
        controls
        autoPlay
        playsInline
        className="absolute inset-0 h-full w-full object-contain"
        aria-label="Product video"
      />
    );
  }
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label="Play product video"
      className="group absolute inset-0 flex items-center justify-center"
    >
      {video.poster && (
        <Image
          src={video.poster.url}
          alt={video.poster.altText ?? "Product video"}
          fill
          className="object-contain"
          sizes={sizes}
        />
      )}
      <span className="relative transition-transform group-hover:scale-105">
        <PlayBadge size="lg" />
      </span>
    </button>
  );
}

// Thumbnail contents for a gallery item (photo, or video poster + play badge).
function ThumbContent({ item }: { item: GalleryItem }) {
  if (item.kind === "image") {
    return <Image src={item.image.url} alt={item.image.altText ?? ""} fill className="object-cover" sizes="64px" />;
  }
  return (
    <>
      {item.video.poster ? (
        <Image src={item.video.poster.url} alt="" fill className="object-cover" sizes="64px" />
      ) : (
        <span className="absolute inset-0 bg-[#1A1A1A]" />
      )}
      <span className="absolute inset-0 flex items-center justify-center">
        <PlayBadge size="sm" />
      </span>
    </>
  );
}

type Layout = "desktop" | "mobile";

type GalleryItem =
  | { kind: "image"; key: string; image: ShopifyImage }
  | { kind: "video"; key: string; video: ProductVideo };

export default function ProductGallery({
  images,
  videos = [],
  title = "",
}: {
  images: ShopifyImage[];
  /** Product name — alt text for photos that have none in Shopify. */
  title?: string;
  /** Appended after the photos as the last gallery items. */
  videos?: ProductVideo[];
}) {
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  // Video slide the shopper started, and in which layout. Desktop and mobile
  // layouts are both in the DOM (one hidden by CSS), so only the layout that
  // was tapped mounts a player. Any slide change stops it.
  const [playingAt, setPlayingAt] = useState<{ idx: number; layout: Layout } | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const media = useProductMedia();

  // Show only the selected colour's images when a colour is chosen, else all.
  const displayImages =
    media?.colourImages && media.colourImages.length > 0 ? media.colourImages : images;
  const items: GalleryItem[] = [
    ...displayImages.map((image) => ({ kind: "image" as const, key: image.url, image })),
    ...videos.map((video) => ({ kind: "video" as const, key: `video:${video.url}`, video })),
  ];
  const imageCount = displayImages.length;
  const count = items.length;
  // Guard against a stale index right after the image set shrinks.
  const safeActive = Math.min(active, Math.max(0, count - 1));
  const isPlaying = (layout: Layout) =>
    playingAt !== null && playingAt.idx === safeActive && playingAt.layout === layout;

  const switchImage = useCallback((idx: number) => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!mq.matches && mainRef.current) {
      gsap.to(mainRef.current, {
        opacity: 0,
        duration: 0.12,
        onComplete: () => {
          setActive(idx);
          gsap.to(mainRef.current, { opacity: 1, duration: 0.2 });
        },
      });
    } else {
      setActive(idx);
    }

    // Scroll selected thumbnail into view on mobile
    if (thumbsRef.current) {
      const thumb = thumbsRef.current.children[idx] as HTMLElement;
      if (thumb) {
        thumb.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    }
  }, []);

  const prev = useCallback(() => setActive((a) => (a - 1 + count) % count), [count]);
  const next = useCallback(() => setActive((a) => (a + 1) % count), [count]);
  // The full-screen viewer is for photos only, so it cycles through photos.
  const prevImage = useCallback(
    () => setActive((a) => (Math.min(a, imageCount - 1) - 1 + imageCount) % imageCount),
    [imageCount],
  );
  const nextImage = useCallback(
    () => setActive((a) => (Math.min(a, imageCount - 1) + 1) % imageCount),
    [imageCount],
  );

  // Leaving a video slide unmounts the player, which stops playback.
  useEffect(() => {
    setPlayingAt((p) => (p && p.idx === active ? p : null));
  }, [active]);

  // Reset to the first image whenever the colour image set changes.
  const colourKey = media?.colourImages?.map((i) => i.url).join("|") ?? "";
  useEffect(() => {
    setActive(0);
  }, [colourKey]);

  // Jump to specific selected variant/colour image
  useEffect(() => {
    if (!media?.selectedImage) return;
    const targetUrl = media.selectedImage.url;
    const foundIdx = displayImages.findIndex((i) => i.url === targetUrl);
    if (foundIdx >= 0) {
      setActive(foundIdx);
    }
  }, [media?.selectedImage, displayImages]);

  // Touch swipe on mobile: swipe left → next image, swipe right → previous.
  // Guarded against multi-touch pinch zooming and vertical scrolling.
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isMultiTouchRef = useRef<boolean>(false);

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      isMultiTouchRef.current = true;
      return;
    }
    isMultiTouchRef.current = false;
    // On a playing video, the bottom strip is the native control bar —
    // dragging there scrubs the video rather than changing slides.
    if (isPlaying("mobile")) {
      const rect = e.currentTarget.getBoundingClientRect();
      if (e.touches[0].clientY > rect.bottom - 64) {
        touchStartX.current = null;
        touchStartY.current = null;
        return;
      }
    }
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 1) {
      isMultiTouchRef.current = true;
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (isMultiTouchRef.current || touchStartX.current === null || touchStartY.current === null) {
      touchStartX.current = null;
      touchStartY.current = null;
      isMultiTouchRef.current = false;
      return;
    }

    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    // Only switch image if movement is strictly horizontal and exceeds 70px threshold
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      (dx < 0 ? next : prev)();
    }
  };

  // Lightbox: lock body scroll and wire up keyboard (Esc to close, arrows to navigate).
  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
      else if (e.key === "ArrowLeft") prevImage();
      else if (e.key === "ArrowRight") nextImage();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [zoomOpen, prevImage, nextImage]);

  if (count === 0) {
    return (
      <div className="aspect-[3/4] w-full rounded bg-[#F5EDE0] flex items-center justify-center text-6xl">
        🧣
      </div>
    );
  }

  const currentItem = items[safeActive];
  // Photo shown in the full-screen viewer (videos never open it).
  const currentImage = displayImages[Math.min(safeActive, imageCount - 1)];

  // Main slide body: the photo, or the video slide. Called as a function (not
  // rendered as <Component/>) so re-renders don't remount a playing video.
  const renderMainSlide = (layout: Layout, sizes: string) =>
    currentItem.kind === "video" ? (
      <VideoSlide
        video={currentItem.video}
        sizes={sizes}
        playing={isPlaying(layout)}
        onPlay={() => setPlayingAt({ idx: safeActive, layout })}
      />
    ) : (
      <Image
        src={currentItem.image.url}
        alt={currentItem.image.altText || title}
        fill
        className="object-contain"
        sizes={sizes}
        priority={safeActive === 0}
      />
    );

  // Reusable floating zoom button shown on each main image.
  const ZoomButton = () => (
    <button
      type="button"
      onClick={() => setZoomOpen(true)}
      aria-label="Zoom image to full screen"
      className="absolute bottom-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-sm shadow-md text-[#8B1A1A] hover:bg-white hover:scale-105 transition-all"
    >
      <ZoomIn className="h-5 w-5" />
    </button>
  );

  return (
    <div className="w-full min-w-0">

      {/* ── Desktop layout: vertical thumbnails left + main image right ── */}
      <div className="hidden md:flex gap-3">
        {/* Vertical thumbnails */}
        <div className="flex flex-col gap-2 w-16 shrink-0">
          {items.map((item, i) => (
            <button
              key={item.key}
              onClick={() => switchImage(i)}
              aria-label={item.kind === "video" ? "View product video" : `View image ${i + 1}`}
              className={`relative aspect-square w-full overflow-hidden rounded border-2 transition-all duration-200 ${
                i === safeActive
                  ? "border-[#8B1A1A] shadow-md"
                  : "border-transparent hover:border-[#D4A96A]"
              }`}
            >
              <ThumbContent item={item} />
            </button>
          ))}
        </div>

        {/* Main image — the zoom button (not the whole image) opens the viewer */}
        <div className="flex-1 relative aspect-[3/4] rounded overflow-hidden bg-[#F5EDE0]">
          <div ref={mainRef} className="absolute inset-0">
            {renderMainSlide("desktop", "50vw")}
          </div>
          {currentItem.kind === "image" && <ZoomButton />}
        </div>
      </div>

      {/* ── Mobile layout: swipeable main + horizontal thumbnails below ── */}
      <div className="md:hidden min-w-0">

        {/* Main image with prev/next arrows + swipe */}
        <div
          className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#F5EDE0]"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <div ref={mainRef} className="w-full h-full">
            {renderMainSlide("mobile", "100vw")}
          </div>

          {currentItem.kind === "image" && <ZoomButton />}

          {/* Prev / Next arrows — only when multiple images */}
          {count > 1 && (
            <>
              <button
                onClick={prev}
                aria-label="Previous image"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm shadow flex items-center justify-center hover:bg-white transition-colors"
              >
                <ChevronLeft className="h-4 w-4 text-[#1A1A1A]" />
              </button>
              <button
                onClick={next}
                aria-label="Next image"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm shadow flex items-center justify-center hover:bg-white transition-colors"
              >
                <ChevronRight className="h-4 w-4 text-[#1A1A1A]" />
              </button>

              {/* Image counter badge — hidden while a video plays (control bar) */}
              <div className={`absolute bottom-2 left-2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded-full ${isPlaying("mobile") ? "hidden" : ""}`}>
                {safeActive + 1} / {count}
              </div>
            </>
          )}
        </div>

        {/* Horizontal thumbnail strip */}
        {count > 1 && (
          <div
            ref={thumbsRef}
            className="flex gap-2 mt-3 overflow-x-auto no-scrollbar pb-1"
          >
            {items.map((item, i) => (
              <button
                key={item.key}
                onClick={() => switchImage(i)}
                aria-label={item.kind === "video" ? "View product video" : `View image ${i + 1}`}
                className={`relative aspect-square shrink-0 w-16 h-16 overflow-hidden rounded border-2 transition-all duration-200 ${
                  i === safeActive
                    ? "border-[#8B1A1A] shadow-sm scale-105"
                    : "border-[#E0D8CF] opacity-70 hover:opacity-100 hover:border-[#D4A96A]"
                }`}
              >
                <ThumbContent item={item} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Full-screen lightbox ── */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          onClick={() => setZoomOpen(false)}
        >
          {/* Close */}
          <button
            onClick={() => setZoomOpen(false)}
            aria-label="Close image viewer"
            className="absolute top-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Full image — object-contain so the whole garment is visible.
              stopPropagation so clicking the image doesn't close the viewer. */}
          <div
            className="relative h-[88vh] w-[94vw] md:w-[92vw] max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={currentImage.url}
              alt={currentImage.altText || title}
              fill
              className="object-contain select-none"
              sizes="92vw"
              priority
            />
          </div>

          {imageCount > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prevImage(); }}
                aria-label="Previous image"
                className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); nextImage(); }}
                aria-label="Next image"
                className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60 transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>

              {/* Counter + thumbnail dots */}
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
                {displayImages.map((img, i) => (
                  <button
                    key={img.url}
                    onClick={(e) => { e.stopPropagation(); setActive(i); }}
                    aria-label={`View image ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      i === Math.min(safeActive, imageCount - 1) ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

    </div>
  );
}
