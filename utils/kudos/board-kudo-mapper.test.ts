import { describe, expect, it } from "vitest";
import { mapKudoRow, type KudosFeedRow } from "./board-kudo-mapper";

/**
 * The mapper is where anonymity either holds or quietly stops holding, so most of
 * this file is about the anonymous branch rather than the happy path.
 *
 * `public.kudos_feed` NULLs every sender field together when `is_anonymous`. These
 * rows are written the way the view actually returns them — a fixture that filled
 * in sender fields on an anonymous row would be testing a state the database never
 * produces.
 */

const SIGNED_ROW: KudosFeedRow = {
  id: "kudo-1",
  recipient_id: "recipient-1",
  recipient_name: "Huỳnh Dương Xuân",
  recipient_avatar_url: "https://example.test/recipient.png",
  recipient_department: "CEVC10",
  recipient_kudos_received: 22,
  recipient_distinct_senders: 21,
  is_anonymous: false,
  sender_id: "sender-1",
  sender_name: "Nguyễn Văn An",
  sender_avatar_url: "https://example.test/sender.png",
  sender_department: "CEVC1",
  sender_kudos_received: 10,
  sender_distinct_senders: 5,
  anonymous_name: null,
  title: "IDOL GIỚI TRẺ",
  body_html: "<p>Cảm ơn bạn</p>",
  created_at: "2026-07-30T03:00:00.000Z",
  hashtag_labels: ["Cống hiến", "Truyền cảm hứng"],
  image_count: 2,
  heart_count: 1000,
};

/** How the view really returns an anonymous Kudo: every sender field NULL. */
const ANONYMOUS_ROW: KudosFeedRow = {
  ...SIGNED_ROW,
  id: "kudo-2",
  is_anonymous: true,
  sender_id: null,
  sender_name: null,
  sender_avatar_url: null,
  sender_department: null,
  sender_kudos_received: null,
  sender_distinct_senders: null,
  anonymous_name: "Một đồng đội",
};

describe("a signed Kudo", () => {
  const kudo = mapKudoRow(SIGNED_ROW, { viewerProfileId: "someone-else" });

  it("carries its sender", () => {
    expect(kudo.sender).not.toBeNull();
    expect(kudo.sender?.fullName).toBe("Nguyễn Văn An");
    expect(kudo.sender?.department).toBe("CEVC1");
  });

  it("derives both reputation scales for both people", () => {
    // 5 distinct senders → rising-hero; 10 received → 1 star.
    expect(kudo.sender?.heroTier).toBe("rising-hero");
    expect(kudo.sender?.hoaThi).toBe(1);
    // 21 distinct senders → legend-hero; 22 received → 2 stars.
    expect(kudo.recipient.heroTier).toBe("legend-hero");
    expect(kudo.recipient.hoaThi).toBe(2);
  });

  it("has no anonymous name", () => {
    expect(kudo.anonymousName).toBeNull();
  });
});

describe("an anonymous Kudo", () => {
  const kudo = mapKudoRow(ANONYMOUS_ROW, { viewerProfileId: "someone-else" });

  it("has NO sender object at all, rather than a blank one", () => {
    // A placeholder person would let a component render a default avatar beside a
    // masked name, which invites the reader to guess. null forces the anonymous
    // branch.
    expect(kudo.sender).toBeNull();
  });

  it("surfaces the alias instead", () => {
    expect(kudo.anonymousName).toBe("Một đồng đội");
  });

  it("still names its recipient — masking is one-sided", () => {
    expect(kudo.recipient.fullName).toBe("Huỳnh Dương Xuân");
  });
});

describe("canHeart", () => {
  it("is false for a signed-out viewer", () => {
    expect(mapKudoRow(SIGNED_ROW, { viewerProfileId: null }).canHeart).toBe(false);
    expect(mapKudoRow(ANONYMOUS_ROW, { viewerProfileId: null }).canHeart).toBe(false);
  });

  it("is false on your own signed Kudo (spec C.4.1)", () => {
    expect(mapKudoRow(SIGNED_ROW, { viewerProfileId: "sender-1" }).canHeart).toBe(false);
  });

  it("is true on someone else's Kudo", () => {
    expect(mapKudoRow(SIGNED_ROW, { viewerProfileId: "someone-else" }).canHeart).toBe(true);
  });

  it("stays true on your own ANONYMOUS Kudo, leaving the refusal to the server", () => {
    // The row masks sender_id, so the client cannot tell this is the viewer's own
    // Kudo — and must not find out. A disabled button would disclose authorship of
    // an anonymous Kudo, which is worse than a server-side refusal.
    expect(mapKudoRow(ANONYMOUS_ROW, { viewerProfileId: "sender-1" }).canHeart).toBe(true);
  });
});

describe("attachments and hearts", () => {
  it("takes ready-to-render URLs, never storage paths", () => {
    const urls = ["https://signed.test/a.png", "https://signed.test/b.png"];
    expect(mapKudoRow(SIGNED_ROW, { viewerProfileId: null, imageUrls: urls }).imageUrls).toEqual(urls);
  });

  it("renders with no attachments when signing was unavailable", () => {
    // image_count is 2 but no URLs arrived — the service key was missing. The card
    // must still map cleanly rather than assuming the two agree.
    const kudo = mapKudoRow(SIGNED_ROW, { viewerProfileId: null });
    expect(kudo.imageUrls).toEqual([]);
    expect(kudo.heartCount).toBe(1000);
  });

  it("defaults hashtag_labels to an empty array when the aggregate returned null", () => {
    const kudo = mapKudoRow({ ...SIGNED_ROW, hashtag_labels: null }, { viewerProfileId: null });
    expect(kudo.hashtagLabels).toEqual([]);
  });

  it("reflects the viewer's own heart", () => {
    expect(mapKudoRow(SIGNED_ROW, { viewerProfileId: "x", heartedByMe: true }).heartedByMe).toBe(true);
  });
});
