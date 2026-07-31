"use client";

import { useState } from "react";
import { HighlightKudoCard } from "./highlight-kudo-card";
import type { HighlightKudo } from "@/types/kudos-board";

export interface HighlightCarouselProps {
  items: HighlightKudo[];
  onHashtagClick: (label: string) => void;
  onToggleHeart?: (kudoId: string) => void;
  onCopyLink?: (kudoId: string) => void;
  anonymousLabel?: string;
  copyLinkLabel?: string;
  detailLabel?: string;
  /** TC 926d92a5. */
  emptyLabel?: string;
  prevAriaLabel?: string;
  nextAriaLabel?: string;
}

// mm:I2940:13470;186:1420 / mm:I2940:13468;186:1420 (also reused at 28px for the B.5 pager).
function ChevronLeft({ className }: { className?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M15.41 16.58L10.83 12L15.41 7.41L14 6L8 12L14 18L15.41 16.58Z" />
    </svg>
  );
}

function ChevronRight({ className }: { className?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8.57959 16.4777L13.1596 11.8977L8.57959 7.3077L9.98959 5.89771L15.9896 11.8977L9.98959 17.8977L8.57959 16.4777Z" />
    </svg>
  );
}

/**
 * "HIGHLIGHT KUDOS" carousel (Figma B.2/B.5, mm:2940:13461 + mm:2940:13471):
 * a 3-card window (faded prev, prominent center, faded next) with big overlay
 * arrows on the card row and a smaller "n/total" pager underneath. Both arrow
 * pairs drive the same `currentIndex` — five cards, one shared position.
 */
export function HighlightCarousel({
  items,
  onHashtagClick,
  onToggleHeart,
  onCopyLink,
  anonymousLabel = "Một người ẩn danh",
  copyLinkLabel = "Copy Link",
  detailLabel = "Xem chi tiết",
  emptyLabel = "Hiện tại chưa có Kudos nào.",
  prevAriaLabel = "Kudos trước",
  nextAriaLabel = "Kudos tiếp theo",
}: HighlightCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (items.length === 0) {
    // mm:2940:13461 empty state (TC 926d92a5)
    return <p className="w-full py-16 text-center text-base leading-6 font-bold text-white">{emptyLabel}</p>;
  }

  /**
   * CLAMP THE INDEX AGAINST THE CURRENT ITEMS.
   *
   * `items` shrinks when a filter is applied, and this component is NOT remounted
   * when that happens — `HighlightSection` reconciles the same instance, so
   * `currentIndex` survives. Page to the fourth card, then narrow the filter to two,
   * and the un-clamped index selects `undefined`; the card then reads
   * `kudo.hashtagLabels.slice(...)` and throws a render-time TypeError, taking the
   * whole board down with it.
   *
   * Clamping during render (rather than in an effect) is React's documented way to
   * adjust state when props change: the correction happens before anything paints,
   * so there is no flash of a wrong card and no cascading re-render.
   */
  const safeIndex = Math.min(currentIndex, items.length - 1);
  if (safeIndex !== currentIndex) {
    setCurrentIndex(safeIndex);
  }

  const isFirst = safeIndex === 0;
  const isLast = safeIndex === items.length - 1;
  const prevItem = isFirst ? undefined : items[safeIndex - 1];
  const nextItem = isLast ? undefined : items[safeIndex + 1];

  const cardProps = { anonymousLabel, copyLinkLabel, detailLabel, onHashtagClick, onToggleHeart, onCopyLink };

  return (
    <div className="flex w-full flex-col">
      {/* mm:2940:13461 (B.2_HIGHLIGHT KUDOS) */}
      <div className="relative flex w-full items-center justify-center gap-6 overflow-hidden px-20 py-6">
        {prevItem && <HighlightKudoCard kudo={prevItem} interactive={false} className="opacity-40" {...cardProps} />}
        <HighlightKudoCard kudo={items[safeIndex]} {...cardProps} />
        {nextItem && <HighlightKudoCard kudo={nextItem} interactive={false} className="opacity-40" {...cardProps} />}

        {/* mm:2940:13470 (B.2.1_Button lùi) */}
        <button
          type="button"
          aria-label={prevAriaLabel}
          disabled={isFirst}
          onClick={() => setCurrentIndex((i) => i - 1)}
          className="absolute left-5 flex h-20 w-20 items-center justify-center rounded text-white transition-opacity duration-200 disabled:opacity-30"
        >
          <ChevronLeft className="h-[60px] w-[60px]" />
        </button>
        {/* mm:2940:13468 (B.2.2_Button tiến) */}
        <button
          type="button"
          aria-label={nextAriaLabel}
          disabled={isLast}
          onClick={() => setCurrentIndex((i) => i + 1)}
          className="absolute right-5 flex h-20 w-20 items-center justify-center rounded text-white transition-opacity duration-200 disabled:opacity-30"
        >
          <ChevronRight className="h-[60px] w-[60px]" />
        </button>
      </div>

      {/* mm:2940:13471 (B.5_slide) */}
      <div className="flex w-full items-center justify-center gap-8 py-6">
        <button
          type="button"
          aria-label={prevAriaLabel}
          disabled={isFirst}
          onClick={() => setCurrentIndex((i) => i - 1)}
          className="flex h-12 w-12 items-center justify-center rounded text-[#999999] transition-opacity duration-200 disabled:opacity-30"
        >
          <ChevronLeft className="h-7 w-7" />
        </button>
        {/* mm:2940:13473 (B.5.2_số trang) */}
        <span className="text-[28px] leading-9 font-bold text-[#999999]" aria-live="polite">
          {safeIndex + 1}/{items.length}
        </span>
        <button
          type="button"
          aria-label={nextAriaLabel}
          disabled={isLast}
          onClick={() => setCurrentIndex((i) => i + 1)}
          className="flex h-12 w-12 items-center justify-center rounded text-[#999999] transition-opacity duration-200 disabled:opacity-30"
        >
          <ChevronRight className="h-7 w-7" />
        </button>
      </div>
    </div>
  );
}
