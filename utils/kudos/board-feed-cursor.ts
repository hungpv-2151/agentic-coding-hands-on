/**
 * Keyset cursor for the ALL KUDOS feed.
 *
 * WHY KEYSET AND NOT OFFSET. The board is live: Kudos arrive while a reader
 * scrolls. With `range(20, 29)` every insert at the head shifts the whole window
 * down one, so page 2 re-serves a card from page 1 and drops one that was never
 * shown. On an event screen that reads as the feed glitching. A cursor anchored to
 * the last row's own sort key is immune — new rows land above it and simply do not
 * affect what comes next.
 *
 * The sort key is `(created_at desc, id desc)`. `created_at` alone is not unique
 * — two Kudos submitted in the same millisecond would make the boundary ambiguous
 * and could drop one — so `id` breaks the tie and makes the ordering total.
 */

export interface FeedCursor {
  createdAt: string;
  id: string;
}

/**
 * Encode a cursor for the URL.
 *
 * Opaque to callers by intent: the shape is this module's business, so an
 * `encode`/`decode` pair can change the format later without a client having
 * built a URL by hand. Base64url because a cursor rides in a query string, and a
 * raw ISO timestamp plus a uuid would need escaping.
 */
export function encodeFeedCursor(cursor: FeedCursor): string {
  return Buffer.from(`${cursor.createdAt}|${cursor.id}`, "utf8").toString("base64url");
}

/**
 * Decode a cursor from the URL, or `null` if it is not one.
 *
 * Returns null rather than throwing on anything malformed. A cursor arrives from
 * a query string, which means a user can edit it, a crawler can truncate it, and
 * an old link can outlive a format change. All three should quietly serve page 1
 * — none of them is worth a 500.
 */
export function decodeFeedCursor(raw: string | null | undefined): FeedCursor | null {
  if (!raw) return null;

  try {
    const decoded = Buffer.from(raw, "base64url").toString("utf8");
    // Split on the FIRST separator, not the last. An ISO-8601 timestamp cannot
    // contain "|", so everything after the first one belongs to the id — which
    // keeps this correct even for an id format that does contain the character.
    const separator = decoded.indexOf("|");
    if (separator <= 0) return null;

    const createdAt = decoded.slice(0, separator);
    const id = decoded.slice(separator + 1);
    if (!createdAt || !id) return null;

    // A timestamp that does not parse would produce a comparison against
    // "Invalid Date" downstream and silently return nothing.
    if (Number.isNaN(Date.parse(createdAt))) return null;

    return { createdAt, id };
  } catch {
    return null;
  }
}
