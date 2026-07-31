import "server-only";

import { BOARD_FEED_PAGE_SIZE, type BoardFeedPage } from "@/types/kudos-board";
import type { ProfileKudosDirection } from "@/types/profile";
import { createClient } from "@/utils/supabase/server";
import {
  KUDOS_FEED_COLUMNS,
  mapKudoRow,
  type KudosFeedRow,
} from "@/utils/kudos/board-kudo-mapper";
import { decodeFeedCursor, encodeFeedCursor } from "@/utils/kudos/board-feed-cursor";
import { getHeartedKudoIds, getViewerProfileId } from "@/utils/kudos/board-viewer";
import { signKudoImageUrls } from "@/utils/kudos/signed-image-urls";

/**
 * The profile page's KUDOS feed, in either direction.
 *
 * Received and Sent read DIFFERENT views, and that asymmetry is the whole point of
 * this module:
 *
 *   received → `public.kudos_feed`          .eq(recipient_id, target)
 *   sent     → `public.own_sent_kudos_feed` (no filter — the view IS the filter)
 *
 * `recipient_id` is never masked, so `kudos_feed` already answers Received for the
 * caller and for anyone else alike — no new plumbing. `sender_id` IS masked when a
 * Kudo is anonymous, so a `.eq("sender_id", me)` Sent list would silently drop
 * every anonymous Kudo the caller sent and under-report against the
 * `profile_kudos_stats.kudos_sent` count beside it. The definer view closes that
 * without unmasking anything in `kudos_feed`.
 *
 * Everything else — cursor encoding, page size, heart resolution, image signing,
 * the mapper — is reused verbatim from the board. The two feeds render the same
 * cards because they run the same code, not because two implementations agree.
 */

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Rows → `BoardKudo`s, resolving hearts and attachments in bulk.
 *
 * Two round trips for a whole page regardless of its size, as `board-feed.ts` does:
 * one for the viewer's hearts, one to read and sign every attachment. A per-card
 * version of either is an N+1 on a page that infinite-scrolls.
 */
async function hydrate(rows: KudosFeedRow[], viewerProfileId: string | null) {
  if (rows.length === 0) return [];

  const kudoIds = rows.map((row) => row.id);
  // Only ask storage about Kudos that actually carry an attachment — `image_count`
  // rides along on both views precisely so a text-only page skips that round trip.
  const withImages = rows.filter((row) => row.image_count > 0).map((row) => row.id);

  const [heartedIds, imageUrls] = await Promise.all([
    getHeartedKudoIds(viewerProfileId, kudoIds),
    signKudoImageUrls(withImages),
  ]);

  return rows.map((row) =>
    mapKudoRow(row, {
      imageUrls: imageUrls.get(row.id) ?? [],
      heartedByMe: heartedIds.has(row.id),
      viewerProfileId,
    }),
  );
}

/**
 * The base query for one direction, before ordering and paging.
 *
 * Both branches request `KUDOS_FEED_COLUMNS` — the same constant, not a copy. That
 * is what holds `own_sent_kudos_feed`'s column list to `kudos_feed`'s: if the view
 * ever drifts, every Sent query fails loudly at the database instead of the mapper
 * quietly reading `undefined` into a card.
 */
function directionQuery(
  supabase: SupabaseServerClient,
  profileId: string,
  direction: ProfileKudosDirection,
) {
  if (direction === "sent") {
    // No `.eq()` here on purpose. The view's own `where sender_id =
    // current_profile_id()` is the security boundary — adding a client-supplied
    // filter would suggest this call site is what enforces it. It is not.
    return supabase.from("own_sent_kudos_feed").select(KUDOS_FEED_COLUMNS);
  }

  return supabase.from("kudos_feed").select(KUDOS_FEED_COLUMNS).eq("recipient_id", profileId);
}

/**
 * One keyset page of the profile's KUDOS feed, newest first.
 *
 * Keyset rather than offset for the reason `board-feed-cursor.ts` spells out: Kudos
 * arrive while a reader scrolls, and every insert at the head shifts an offset
 * window down one, which shows up as duplicated and skipped cards.
 *
 * `isSelf` is DERIVED here from the session rather than accepted as a parameter.
 * This function is reached from a Server Action during infinite scroll, so a
 * parameter would be client-supplied — and while the definer view would still
 * refuse to hand over another Sunner's rows, a forged flag should not get as far as
 * being harmless by luck. Asking a Sent question about someone else is a caller
 * bug, so it throws rather than degrading to an empty list that would look like
 * "they have sent nothing".
 */
export async function getProfileFeedPage({
  profileId,
  direction,
  cursor,
  limit = BOARD_FEED_PAGE_SIZE,
}: {
  profileId: string;
  direction: ProfileKudosDirection;
  cursor?: string | null;
  limit?: number;
}): Promise<BoardFeedPage> {
  const viewerProfileId = await getViewerProfileId();

  if (direction === "sent" && profileId !== viewerProfileId) {
    throw new Error(
      "[profile] the Sent feed is caller-only — another Sunner's profile offers Received only",
    );
  }

  const supabase = await createClient();
  let query = directionQuery(supabase, profileId, direction);

  const decoded = decodeFeedCursor(cursor);
  if (decoded) {
    // The keyset predicate under `(created_at desc, id desc)`: everything strictly
    // older than the cursor row. The `or` is what makes the tie-break work — rows
    // sharing a timestamp are separated by id, so a same-millisecond pair can
    // neither repeat nor go missing.
    query = query.or(
      `created_at.lt.${decoded.createdAt},` +
        `and(created_at.eq.${decoded.createdAt},id.lt.${decoded.id})`,
    );
  }

  // One extra row is the cheapest way to learn whether another page exists, without
  // a COUNT over a table that is being written to.
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)
    .returns<KudosFeedRow[]>();

  if (error) {
    console.error("[profile] %s feed query failed: %s", direction, error.message);
    return { items: [], nextCursor: null };
  }

  const rows = data ?? [];
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page.at(-1);

  return {
    items: await hydrate(page, viewerProfileId),
    nextCursor:
      hasMore && last
        ? encodeFeedCursor({ createdAt: last.created_at, id: last.id })
        : null,
  };
}
