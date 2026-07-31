import "server-only";

import {
  BOARD_FEED_PAGE_SIZE,
  HIGHLIGHT_KUDO_COUNT,
  type BoardFeedPage,
  type BoardFilters,
  type HighlightKudo,
} from "@/types/kudos-board";
import { createClient } from "@/utils/supabase/server";
import {
  KUDOS_FEED_COLUMNS,
  mapKudoRow,
  type KudosFeedRow,
} from "./board-kudo-mapper";
import { decodeFeedCursor, encodeFeedCursor } from "./board-feed-cursor";
import { getHeartedKudoIds, getViewerProfileId } from "./board-viewer";
import { signKudoImageUrls } from "./signed-image-urls";

/**
 * The two Kudos lists on the board: the ALL KUDOS feed and the HIGHLIGHT
 * carousel.
 *
 * They live together because they differ in exactly two ways — ordering and page
 * size — and share everything else: the same view, the same filters, the same
 * mapper, the same image signing. Splitting them into separate modules is how the
 * filter semantics of one would drift from the other, which is precisely the bug
 * spec B.1 warns about ("lọc cả phần Highlight Kudos và All Kudos").
 *
 * Both read `public.kudos_feed`, never `public.kudos`. The view masks anonymous
 * senders; the base table does not.
 */

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * The filtered base query, before ordering and paging.
 *
 * `hashtag_labels` is a text[] on the view, so a hashtag filter is a containment
 * test rather than an equality one — a Kudo carries up to five tags and matches if
 * any one of them is the selected tag.
 *
 * The department filter matches the RECIPIENT's department, per the dropdown spec:
 * "lọc ra các lời cảm ơn đến người thuộc phòng ban này". Filtering on the sender
 * would be wrong twice over — an anonymous Kudo has no visible sender department,
 * so those Kudos would vanish from every department filter and the masking would
 * become detectable by elimination.
 */
function filteredFeedQuery(supabase: SupabaseServerClient, filters: BoardFilters) {
  let query = supabase.from("kudos_feed").select(KUDOS_FEED_COLUMNS);

  if (filters.hashtag) {
    query = query.contains("hashtag_labels", [filters.hashtag]);
  }
  if (filters.department) {
    query = query.eq("recipient_department", filters.department);
  }

  return query;
}

/**
 * Turn feed rows into `BoardKudo`s, resolving hearts and attachments in bulk.
 *
 * Two round trips for a whole page regardless of its size — one for the viewer's
 * hearts, one to read and sign every attachment. A per-card version of either
 * would be an N+1 on the hottest path in the app.
 */
async function hydrate(
  rows: KudosFeedRow[],
  viewerProfileId: string | null,
): Promise<HighlightKudo[]> {
  if (rows.length === 0) return [];

  const kudoIds = rows.map((row) => row.id);

  // Only ask about attachments for Kudos that actually have one. `image_count`
  // rides along on the view precisely so a text-only page can skip the storage
  // round trip entirely.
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
 * One keyset page of the ALL KUDOS feed, newest first.
 *
 * See `board-feed-cursor.ts` for why this is keyset rather than offset — on a live
 * board, offsets duplicate and skip cards as new Kudos arrive mid-scroll.
 */
export async function getBoardFeed({
  filters,
  cursor,
  limit = BOARD_FEED_PAGE_SIZE,
}: {
  filters: BoardFilters;
  cursor?: string | null;
  limit?: number;
}): Promise<BoardFeedPage> {
  const supabase = await createClient();
  const viewerProfileId = await getViewerProfileId();

  let query = filteredFeedQuery(supabase, filters);

  const decoded = decodeFeedCursor(cursor);
  if (decoded) {
    // The keyset predicate, spelled out: everything strictly older than the
    // cursor row under `(created_at desc, id desc)`. The `or` is what makes the
    // tie-break work — rows sharing a timestamp are separated by id, so a
    // same-millisecond pair can neither repeat nor go missing.
    query = query.or(
      `created_at.lt.${decoded.createdAt},` +
        `and(created_at.eq.${decoded.createdAt},id.lt.${decoded.id})`,
    );
  }

  // One extra row is the cheapest way to learn whether another page exists,
  // without a second COUNT over a table that is being written to.
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)
    .returns<KudosFeedRow[]>();

  if (error) {
    console.error("[kudos-board] feed query failed: %s", error.message);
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

/**
 * The HIGHLIGHT carousel: the most-hearted Kudos, subject to the same filters.
 *
 * Ties are broken by `created_at desc` so the order is STABLE between requests.
 * Without a tie-break, a board where many Kudos sit on the same heart count would
 * reshuffle its carousel on every render — and at an event, where hearts arrive in
 * bursts, that is the common case rather than the edge one.
 */
export async function getHighlightKudos({
  filters,
  limit = HIGHLIGHT_KUDO_COUNT,
}: {
  filters: BoardFilters;
  limit?: number;
}): Promise<HighlightKudo[]> {
  const supabase = await createClient();
  const viewerProfileId = await getViewerProfileId();

  const { data, error } = await filteredFeedQuery(supabase, filters)
    .order("heart_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<KudosFeedRow[]>();

  if (error) {
    console.error("[kudos-board] highlight query failed: %s", error.message);
    return [];
  }

  return hydrate(data ?? [], viewerProfileId);
}
