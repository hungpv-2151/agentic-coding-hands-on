"use client";

import { useCallback, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { KudosBoardMessages } from "@/types/i18n";
import type { BoardKudo } from "@/types/kudos-board";
import { copyKudoLink } from "@/utils/kudos/copy-kudo-link";
import { useBoardRealtime } from "@/utils/kudos/use-board-realtime";
import { toggleHeart } from "./actions";

/**
 * Everything the Live Board does in response to a click.
 *
 * Split out of `kudos-board.tsx` so that component is a layout and this is the
 * behaviour — which also keeps both under the 200-line house limit. Nothing here
 * renders; it returns handlers and the small amount of state they own.
 */

/** The viewer's own heart actions, keyed by Kudo id. */
export type HeartOverrides = Record<string, { hearted: boolean; count: number }>;

export function useBoardInteractions({
  t,
  isAuthenticated,
}: {
  t: KudosBoardMessages;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [composeOpen, setComposeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [spotlightSearch, setSpotlightSearch] = useState("");
  const [heartOverrides, setHeartOverrides] = useState<HeartOverrides>({});

  const refreshFromServer = useCallback(() => {
    // Re-runs the Server Component against the current URL, so the refreshed data
    // already respects the active filters.
    startTransition(() => router.refresh());
  }, [router]);

  const { pendingCount, refresh: consumeRealtime } = useBoardRealtime(refreshFromServer);

  /**
   * Rewrite one filter in the URL and let the server re-read.
   *
   * The URL is the single source of truth for filter state: the database recomputes
   * "top 5 by hearts" rather than the client re-sorting a stale page, a filtered
   * board is a shareable link, and back/forward work with no bookkeeping.
   */
  const setFilter = useCallback(
    (key: "hashtag" | "department", value: string | null) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value) next.set(key, value);
      else next.delete(key);

      // The carousel resetting to page 1 (spec B.1) comes for free — a fresh server
      // render rebuilds it from scratch.
      const query = next.toString();
      startTransition(() => router.push(query ? `${pathname}?${query}` : pathname));
    },
    [pathname, router, searchParams],
  );

  const openCompose = useCallback(() => {
    // Signed-out visitors go to /login rather than into a modal they could fill in
    // and never submit — the same honest failure `home-floating-actions.tsx` makes.
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    setComposeOpen(true);
  }, [isAuthenticated, router]);

  const handleHeart = useCallback(
    async (kudoId: string) => {
      if (!isAuthenticated) {
        setToast(t.card.signInToHeartToast);
        return;
      }

      const result = await toggleHeart(kudoId);

      if (!result.ok) {
        setToast(
          result.reason === "own-kudo"
            ? t.card.ownKudosToast
            : result.reason === "unauthenticated"
              ? t.card.signInToHeartToast
              : t.card.heartFailedToast,
        );
        return;
      }

      // Adopt the SERVER's count rather than incrementing our own. At an event many
      // people heart the same Kudo within seconds, so a locally-incremented number
      // drifts almost immediately.
      setHeartOverrides((prev) => ({
        ...prev,
        [kudoId]: { hearted: result.hearted, count: result.heartCount },
      }));
    },
    [isAuthenticated, t.card],
  );

  const handleCopyLink = useCallback(
    async (kudoId: string) => {
      const copied = await copyKudoLink(kudoId);
      setToast(copied ? t.card.copiedToast : t.card.copyFailedToast);
    },
    [t.card],
  );

  const handleHashtagClick = useCallback(
    (label: string) => setFilter("hashtag", label),
    [setFilter],
  );

  const openKudoDetail = useCallback(
    (kudoId: string) => router.push(`/kudos/${kudoId}`),
    [router],
  );

  const openProfile = useCallback(
    (profileId: string) => router.push(`/profile?id=${profileId}`),
    [router],
  );

  /** Overlay the viewer's own heart actions onto server data. */
  const applyHearts = useCallback(
    (kudos: BoardKudo[]): BoardKudo[] =>
      kudos.map((kudo) => {
        const override = heartOverrides[kudo.id];
        return override
          ? { ...kudo, heartedByMe: override.hearted, heartCount: override.count }
          : kudo;
      }),
    [heartOverrides],
  );

  return {
    composeOpen,
    closeCompose: useCallback(() => setComposeOpen(false), []),
    openCompose,
    toast,
    dismissToast: useCallback(() => setToast(null), []),
    spotlightSearch,
    setSpotlightSearch,
    heartOverrides,
    applyHearts,
    setFilter,
    handleHeart,
    handleCopyLink,
    handleHashtagClick,
    openKudoDetail,
    openProfile,
    pendingCount,
    consumeRealtime,
  };
}
