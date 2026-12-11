"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shows a product list in batches so long grids stay fast on phones. Every
 * product is still reachable: the next batch loads automatically as the
 * shopper nears the end of the grid, with a button as a fallback.
 */
export function useIncremental<T>(items: T[], step = 24) {
  const [count, setCount] = useState(step);
  // New filter/sort result → start again from the first batch.
  useEffect(() => setCount(step), [items, step]);
  const showMore = useCallback(() => setCount((c) => c + step), [step]);
  return {
    visible: items.length > count ? items.slice(0, count) : items,
    remaining: Math.max(0, items.length - count),
    showMore,
  };
}

export default function LoadMore({ remaining, onMore }: { remaining: number; onMore: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || remaining <= 0 || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && onMore(),
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [remaining, onMore]);

  if (remaining <= 0) return null;
  return (
    <div ref={ref} className="mt-8 flex justify-center">
      <button
        type="button"
        onClick={onMore}
        className="rounded border border-[#8B1A1A] px-6 py-2.5 text-sm font-semibold text-[#8B1A1A] hover:bg-[#8B1A1A] hover:text-white transition-colors"
      >
        Show more ({remaining} more)
      </button>
    </div>
  );
}
