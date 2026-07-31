import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOARD_FEED_PAGE_SIZE } from "@/types/kudos-board";
import { KUDOS_FEED_COLUMNS, type KudosFeedRow } from "@/utils/kudos/board-kudo-mapper";
import { encodeFeedCursor } from "@/utils/kudos/board-feed-cursor";

/**
 * What this file is really testing: that Received and Sent read the RIGHT PLACE.
 *
 * The direction split is the whole security design of this feature — Received filters
 * the masked `kudos_feed` on a public `recipient_id`, Sent reads a definer view whose
 * own `where` clause is the boundary. Getting those backwards, or adding a
 * `sender_id` filter to the Sent branch, are both bugs that type-check perfectly and
 * would only show up as "my anonymous Kudos are missing" (harmless-looking) or "I can
 * see someone else's sent list" (not).
 *
 * So the Supabase client is stubbed and the ASSERTIONS ARE ON THE QUERY: which
 * relation, which filters, which ordering. A test that mocked the return value and
 * checked the cards would pass just as happily with the two branches swapped.
 */

const VIEWER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

/** One recorded query, as `spyClient` saw it built. */
interface RecordedQuery {
  relation: string;
  columns: string;
  eq: [string, unknown][];
  or: string[];
  order: [string, boolean][];
  limit: number | null;
}

const queries: RecordedQuery[] = [];
let rowsToReturn: KudosFeedRow[] = [];
let errorToReturn: { message: string } | null = null;

/**
 * A chainable stand-in for the PostgREST builder.
 *
 * Mirrors only the surface `profile-feed.ts` uses. `returns()` is the terminal call
 * that resolves, matching the real client, so a chain that forgets a link fails here
 * rather than silently resolving to nothing.
 */
function builder(record: RecordedQuery) {
  const chain = {
    eq(column: string, value: unknown) {
      record.eq.push([column, value]);
      return chain;
    },
    or(predicate: string) {
      record.or.push(predicate);
      return chain;
    },
    order(column: string, options?: { ascending?: boolean }) {
      record.order.push([column, options?.ascending ?? true]);
      return chain;
    },
    limit(count: number) {
      record.limit = count;
      return chain;
    },
    returns: async () => ({ data: errorToReturn ? null : rowsToReturn, error: errorToReturn }),
  };
  return chain;
}

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    from(relation: string) {
      return {
        select(columns: string) {
          const record: RecordedQuery = {
            relation,
            columns,
            eq: [],
            or: [],
            order: [],
            limit: null,
          };
          queries.push(record);
          return builder(record);
        },
      };
    },
  }),
}));

const getViewerProfileId = vi.fn(async () => VIEWER as string | null);

vi.mock("@/utils/kudos/board-viewer", () => ({
  getViewerProfileId: () => getViewerProfileId(),
  getHeartedKudoIds: async () => new Set<string>(),
}));

vi.mock("@/utils/kudos/signed-image-urls", () => ({
  signKudoImageUrls: async () => new Map<string, string[]>(),
}));

const { getProfileFeedPage } = await import("./profile-feed");

function row(overrides: Partial<KudosFeedRow> = {}): KudosFeedRow {
  return {
    id: "kudo-1",
    recipient_id: OTHER,
    recipient_name: "Recipient",
    recipient_avatar_url: null,
    recipient_department: null,
    recipient_kudos_received: 0,
    recipient_distinct_senders: 0,
    is_anonymous: false,
    sender_id: VIEWER,
    sender_name: "Sender",
    sender_avatar_url: null,
    sender_department: null,
    sender_kudos_received: 0,
    sender_distinct_senders: 0,
    anonymous_name: null,
    title: "IDOL GIỚI TRẺ",
    body_html: "<p>Cảm ơn bạn</p>",
    created_at: "2026-07-31T10:00:00.000Z",
    hashtag_labels: [],
    image_count: 0,
    heart_count: 0,
    ...overrides,
  };
}

beforeEach(() => {
  queries.length = 0;
  rowsToReturn = [];
  errorToReturn = null;
  getViewerProfileId.mockResolvedValue(VIEWER);
});

describe("getProfileFeedPage — which relation each direction reads", () => {
  it("reads the masked kudos_feed for Received, filtered on recipient_id", async () => {
    await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(queries).toHaveLength(1);
    expect(queries[0].relation).toBe("kudos_feed");
    expect(queries[0].eq).toEqual([["recipient_id", OTHER]]);
  });

  it("reads own_sent_kudos_feed for Sent", async () => {
    await getProfileFeedPage({ profileId: VIEWER, direction: "sent" });

    expect(queries[0].relation).toBe("own_sent_kudos_feed");
  });

  it("adds NO filter to the Sent query — the view's where clause is the boundary", async () => {
    // A `.eq("sender_id", me)` here would look like belt-and-braces and would in fact
    // reintroduce the exact bug the view exists to fix: `sender_id` is NULL on an
    // anonymous Kudo, so the filter would drop every one the caller sent anonymously.
    await getProfileFeedPage({ profileId: VIEWER, direction: "sent" });

    expect(queries[0].eq).toEqual([]);
  });

  it("requests the same column list for both directions", async () => {
    // This is what holds `own_sent_kudos_feed`'s shape to `kudos_feed`'s: one shared
    // constant, so a drifting view fails loudly at the database instead of the mapper
    // quietly reading undefined into a card.
    await getProfileFeedPage({ profileId: OTHER, direction: "received" });
    await getProfileFeedPage({ profileId: VIEWER, direction: "sent" });

    expect(queries[0].columns).toBe(KUDOS_FEED_COLUMNS);
    expect(queries[1].columns).toBe(KUDOS_FEED_COLUMNS);
  });
});

describe("getProfileFeedPage — Sent is caller-only", () => {
  it("throws when asked for another Sunner's Sent feed", async () => {
    await expect(
      getProfileFeedPage({ profileId: OTHER, direction: "sent" }),
    ).rejects.toThrow(/caller-only/);
  });

  it("issues no query at all when it refuses", async () => {
    await expect(
      getProfileFeedPage({ profileId: OTHER, direction: "sent" }),
    ).rejects.toThrow();

    expect(queries).toHaveLength(0);
  });

  it("throws rather than returning an empty page", async () => {
    // An empty list would render as "they have sent nothing", which is a false
    // statement about a real person rather than a caller bug being reported.
    await expect(
      getProfileFeedPage({ profileId: OTHER, direction: "sent" }),
    ).rejects.toThrow();
  });

  it("refuses Sent for a signed-out caller", async () => {
    getViewerProfileId.mockResolvedValue(null);

    await expect(
      getProfileFeedPage({ profileId: VIEWER, direction: "sent" }),
    ).rejects.toThrow(/caller-only/);
  });

  it("still serves Received to a signed-out caller", async () => {
    // `/profile` is session-gated, so this should not arise — but Received depends on
    // nothing about the viewer except their own heart state, so it degrades rather
    // than throwing.
    getViewerProfileId.mockResolvedValue(null);

    const page = await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(page.items).toEqual([]);
    expect(queries[0].relation).toBe("kudos_feed");
  });
});

describe("getProfileFeedPage — keyset paging", () => {
  it("orders by created_at then id, both descending", async () => {
    await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(queries[0].order).toEqual([
      ["created_at", false],
      ["id", false],
    ]);
  });

  it("asks for one row beyond the page size, to detect a next page", async () => {
    await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(queries[0].limit).toBe(BOARD_FEED_PAGE_SIZE + 1);
  });

  it("adds no keyset predicate on page 1", async () => {
    await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(queries[0].or).toEqual([]);
  });

  it("applies the keyset predicate with an id tie-break when given a cursor", async () => {
    const cursor = encodeFeedCursor({
      createdAt: "2026-07-31T10:00:00.000Z",
      id: "kudo-9",
    });

    await getProfileFeedPage({ profileId: OTHER, direction: "received", cursor });

    expect(queries[0].or[0]).toBe(
      "created_at.lt.2026-07-31T10:00:00.000Z," +
        "and(created_at.eq.2026-07-31T10:00:00.000Z,id.lt.kudo-9)",
    );
  });

  it("serves page 1 for a malformed cursor rather than throwing", async () => {
    // A cursor rides in client state and can be truncated or outlive a format change.
    // None of those is worth a 500.
    await getProfileFeedPage({
      profileId: OTHER,
      direction: "received",
      cursor: "not-a-cursor",
    });

    expect(queries[0].or).toEqual([]);
  });

  it("returns a next cursor built from the last row of the page, and trims the extra row", async () => {
    rowsToReturn = Array.from({ length: BOARD_FEED_PAGE_SIZE + 1 }, (_, index) =>
      row({ id: `kudo-${index}`, created_at: `2026-07-3${index % 9}T10:00:00.000Z` }),
    );

    const page = await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(page.items).toHaveLength(BOARD_FEED_PAGE_SIZE);
    expect(page.nextCursor).not.toBeNull();
  });

  it("returns a null cursor on the last page", async () => {
    rowsToReturn = [row()];

    const page = await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBeNull();
  });

  it("returns an empty page rather than throwing when the query fails", async () => {
    errorToReturn = { message: "boom" };

    const page = await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(page).toEqual({ items: [], nextCursor: null });
  });
});

describe("getProfileFeedPage — card shapes match the board's", () => {
  it("maps rows through the board's mapper, masking an anonymous sender", async () => {
    // The Received feed on a profile must be indistinguishable from the same Kudo on
    // /kudos — same mapper, no divergence. Masking is the visible proof of that.
    rowsToReturn = [row({ is_anonymous: true, sender_id: null, anonymous_name: "Bí ẩn" })];

    const page = await getProfileFeedPage({ profileId: OTHER, direction: "received" });

    expect(page.items[0].sender).toBeNull();
    expect(page.items[0].anonymousName).toBe("Bí ẩn");
  });

  it("keeps the sender on your own Sent cards, and badges the anonymous ones", async () => {
    // `own_sent_kudos_feed` does not mask — every row belongs to whoever is reading —
    // but the flag rides along so the card can show its author how it appeared to
    // everyone else.
    rowsToReturn = [row({ is_anonymous: false, sender_id: VIEWER })];

    const page = await getProfileFeedPage({ profileId: VIEWER, direction: "sent" });

    expect(page.items[0].sender?.id).toBe(VIEWER);
  });

  it("refuses a heart on your own Kudo, as the board does", async () => {
    rowsToReturn = [row({ sender_id: VIEWER, is_anonymous: false })];

    const page = await getProfileFeedPage({ profileId: VIEWER, direction: "sent" });

    expect(page.items[0].canHeart).toBe(false);
  });
});
