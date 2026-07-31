"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardFilters, BoardKudo } from "@/types/kudos-board";
import { loadMoreBoardFeed } from "../actions";

interface BoardFeedLoaderProps {
  initialItems: BoardKudo[];
  initialCursor: string | null;
  filters: BoardFilters;
  /** The viewer's own heart actions, overlaid onto pages fetched after mount. */
  heartOverrides: Record<string, { hearted: boolean; count: number }>;
  renderFeed: (kudos: BoardKudo[]) => React.ReactNode;
  loadingLabel: string;
  endLabel: string;
}

/**
 * Infinite scroll for the ALL KUDOS feed (spec C: "Pagination / scroll: infinity
 * scroll").
 *
 * Owns the accumulated pages and nothing else — the feed's appearance belongs to
 * `AllKudosSection`, which arrives through `renderFeed`. That split is what keeps
 * this component about paging rather than about cards.
 *
 * RESETTING ON A FILTER CHANGE is the caller's job, via `key`. `kudos-board.tsx`
 * keys this component on the active filters, so React discards the accumulated
 * pages when they change — no syncing effect, and no chance of showing cards that
 * no longer match the filter.
 *
 * A realtime refresh deliberately does NOT reset. It replaces `initialItems` with a
 * fresh page 1, but everything appended below is still older and still matches the
 * filter — throwing it away would yank the reader back to the top mid-scroll for no
 * reason.
 */
export function BoardFeedLoader({
  initialItems,
  initialCursor,
  filters,
  heartOverrides,
  renderFeed,
  loadingLabel,
  endLabel,
}: BoardFeedLoaderProps) {
  const [extraPages, setExtraPages] = useState<BoardKudo[]>([]);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const sentinel = useRef<HTMLDivElement | null>(null);

  // Held in a ref so the observer effect below does not re-run — and therefore does
  // not re-observe and immediately re-fire — every time a page lands.
  const loadingRef = useRef(false);
  const cursorRef = useRef(cursor);
  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  const loadMore = useCallback(async () => {
    // Guarded against a double fire: IntersectionObserver can deliver two entries
    // for one scroll, and React 19 may invoke the callback again before state has
    // settled. A ref is checked synchronously; state would not be.
    if (loadingRef.current || !cursorRef.current) return;

    loadingRef.current = true;
    setLoading(true);

    try {
      const page = await loadMoreBoardFeed(filters, cursorRef.current);
      setExtraPages((prev) => {
        // Dedupe by id. Keyset paging should not overlap, but a realtime refresh
        // racing a scroll can re-serve a card, and a duplicate React key is a
        // visible bug rather than a quiet one.
        const seen = new Set(prev.map((kudo) => kudo.id));
        return [...prev, ...page.items.filter((kudo) => !seen.has(kudo.id))];
      });
      setCursor(page.nextCursor);
    } catch (err) {
      // Leave the cursor in place so scrolling again retries. A failed page is a
      // pause, not the end of the feed.
      console.error("[kudos-board] could not load the next feed page:", err);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      // Start fetching before the sentinel is actually visible, so the next page is
      // usually already there by the time the reader reaches it.
      { rootMargin: "600px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  // Appended pages are raw server data, so the viewer's own heart actions have to
  // be overlaid here too — `initialItems` arrives already overlaid.
  const withOverrides = extraPages.map((kudo) => {
    const override = heartOverrides[kudo.id];
    return override
      ? { ...kudo, heartedByMe: override.hearted, heartCount: override.count }
      : kudo;
  });

  const all = [...initialItems, ...withOverrides];

  return (
    <>
      {renderFeed(all)}

      <div ref={sentinel} aria-hidden className="h-px w-full" />

      {loading && (
        <p role="status" className="py-4 text-center text-sm text-white/70">
          {loadingLabel}
        </p>
      )}
      {!cursor && all.length > 0 && (
        <p className="py-4 text-center text-sm text-white/50">{endLabel}</p>
      )}
    </>
  );
}
