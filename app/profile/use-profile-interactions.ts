"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { KudosBoardMessages } from "@/types/i18n";
import type { BoardFeedPage, BoardKudo } from "@/types/kudos-board";
import type { ProfileKudosDirection } from "@/types/profile";
import { copyKudoLink } from "@/utils/kudos/copy-kudo-link";
import { toggleHeart } from "@/app/kudos/actions";
import { loadProfileFeedPage } from "./actions";

/**
 * Everything the profile page does in response to a click.
 *
 * Split out of `profile-screen.tsx` so that component is a layout and this is the
 * behaviour — the same division `app/kudos/use-board-interactions.ts` makes, and
 * what keeps both files under the house limit.
 *
 * The card handlers are deliberately the board's, verbatim in behaviour: hearts go
 * through the SAME Server Action (which already refuses self-hearts and signed-out
 * callers, and answers with the authoritative count), and copy-link goes through the
 * same helper. A Kudo card must not behave differently depending on which page it is
 * sitting on.
 */

/** The viewer's own heart actions, keyed by Kudo id. */
export type HeartOverrides = Record<string, { hearted: boolean; count: number }>;

export function useProfileInteractions({
  profileId,
  cardMessages,
  initialFeed,
  initialCursor,
}: {
  profileId: string;
  cardMessages: KudosBoardMessages["card"];
  initialFeed: BoardKudo[];
  initialCursor: string | null;
}) {
  const router = useRouter();

  const [direction, setDirection] = useState<ProfileKudosDirection>("received");
  const [feed, setFeed] = useState<BoardFeedPage>({
    items: initialFeed,
    nextCursor: initialCursor,
  });
  const [switching, setSwitching] = useState(false);
  // The Viết Kudo modal, opened by the write bar on another Sunner's profile. No
  // signed-out branch here, unlike the board's: `/profile` is session-gated, so a
  // reader who can see the bar can always use it.
  const [composeOpen, setComposeOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [heartOverrides, setHeartOverrides] = useState<HeartOverrides>({});

  /**
   * Switch between "Đã nhận" and "Đã gửi".
   *
   * Fetches page 1 of the new direction rather than pushing the direction into the
   * URL and re-rendering the server component. The hero, the badge row and the stats
   * card are identical either way, so a full re-render would re-read all three to
   * change one list. The board makes the opposite call for its filters — those are
   * worth sharing as a link and they change what the whole page is about.
   *
   * The direction flips only once the page has landed. Flipping first would show the
   * new label above the previous direction's cards for as long as the round trip
   * takes, which reads as a wrong answer rather than a slow one.
   */
  const changeDirection = useCallback(
    async (next: ProfileKudosDirection) => {
      if (next === direction || switching) return;

      setSwitching(true);
      try {
        const page = await loadProfileFeedPage(profileId, next, null);
        setDirection(next);
        setFeed(page);
      } catch (err) {
        // The list stays as it was and the label never moves, so the reader is
        // looking at something true rather than at an empty state that would claim
        // they have sent nothing.
        console.error("[profile] could not switch the feed direction:", err);
        setToast(cardMessages.heartFailedToast);
      } finally {
        setSwitching(false);
      }
    },
    [cardMessages.heartFailedToast, direction, profileId, switching],
  );

  /** The next page, for `BoardFeedLoader`. Closes over the active direction. */
  const loadPage = useCallback(
    (cursor: string) => loadProfileFeedPage(profileId, direction, cursor),
    [direction, profileId],
  );

  const handleHeart = useCallback(
    async (kudoId: string) => {
      const result = await toggleHeart(kudoId);

      if (!result.ok) {
        setToast(
          result.reason === "own-kudo"
            ? cardMessages.ownKudosToast
            : result.reason === "unauthenticated"
              ? cardMessages.signInToHeartToast
              : cardMessages.heartFailedToast,
        );
        return;
      }

      // Adopt the SERVER's count rather than incrementing our own — at an event many
      // people heart the same Kudo within seconds, so a local increment drifts almost
      // immediately.
      setHeartOverrides((prev) => ({
        ...prev,
        [kudoId]: { hearted: result.hearted, count: result.heartCount },
      }));
    },
    [cardMessages],
  );

  const handleCopyLink = useCallback(
    async (kudoId: string) => {
      const copied = await copyKudoLink(kudoId);
      setToast(copied ? cardMessages.copiedToast : cardMessages.copyFailedToast);
    },
    [cardMessages],
  );

  /**
   * A hashtag on a profile card goes to the BOARD, filtered.
   *
   * There is no hashtag filter on this page — the design has none, and inventing one
   * would mean "her Kudos tagged #teamwork", a fourth list to page and empty-state.
   * The board already answers "who else was thanked for this", which is what clicking
   * a tag is asking.
   */
  const handleHashtagClick = useCallback(
    (label: string) => router.push(`/kudos?hashtag=${encodeURIComponent(label)}`),
    [router],
  );

  const openKudoDetail = useCallback(
    (kudoId: string) => router.push(`/kudos/${kudoId}`),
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
    direction,
    changeDirection,
    switching,
    feed,
    loadPage,
    composeOpen,
    openCompose: useCallback(() => setComposeOpen(true), []),
    closeCompose: useCallback(() => setComposeOpen(false), []),
    heartOverrides,
    applyHearts,
    handleHeart,
    handleCopyLink,
    handleHashtagClick,
    openKudoDetail,
    toast,
    dismissToast: useCallback(() => setToast(null), []),
  };
}
