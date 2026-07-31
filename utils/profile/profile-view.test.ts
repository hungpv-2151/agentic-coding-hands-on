import { beforeEach, describe, expect, it, vi } from "vitest";
import { PROFILE_BADGE_SLUGS, type ProfileTarget } from "@/types/profile";

/**
 * The read behind the hero, the stats card and the badge row.
 *
 * The rule worth guarding here is the one that cannot be read off the types:
 * `stats` is CALLER-ONLY. This function is the single place that relaxes
 * `getBoardStats()`'s refusal to take a profile id from a request, so it is also
 * the single place where "whose numbers are these?" can go wrong.
 *
 * Only Supabase is mocked. `heroTierFor`/`hoaThiFor` and `profileBadgeSlots` are pure
 * and run for real — stubbing them would leave the two reputation scales asserted as
 * "some function was called" rather than "the right tier came out", which is exactly
 * the bug worth catching: the two take DIFFERENT denominators (distinct senders vs
 * total received) and swapping them puts the wrong badge on the wrong person.
 */

const SELF = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

interface ProfileRowStub {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  department: string | null;
}

interface StatsRowStub {
  kudos_received: number;
  distinct_senders: number;
  kudos_sent: number;
  hearts_received: number;
}

let profileRow: ProfileRowStub | null = null;
let statsRow: StatsRowStub | null = null;
let profileError: { message: string } | null = null;
let statsError: { message: string } | null = null;

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () =>
            table === "profiles"
              ? { data: profileError ? null : profileRow, error: profileError }
              : { data: statsError ? null : statsRow, error: statsError },
        }),
      }),
    }),
  }),
}));

const { getProfileView } = await import("./profile-view");

function target(isSelf: boolean): ProfileTarget {
  return { profileId: isSelf ? SELF : OTHER, isSelf };
}

beforeEach(() => {
  profileRow = { id: SELF, full_name: "Nguyễn Văn A", avatar_url: null, department: "CTO" };
  statsRow = { kudos_received: 12, distinct_senders: 6, kudos_sent: 25, hearts_received: 40 };
  profileError = null;
  statsError = null;
});

describe("getProfileView — stats are caller-only", () => {
  it("returns the caller's counters on their own profile", async () => {
    const view = await getProfileView(target(true));

    expect(view?.stats).toEqual({
      kudosReceived: 12,
      kudosSent: 25,
      heartsReceived: 40,
      secretBoxesOpened: 0,
      secretBoxesUnopened: 0,
    });
  });

  it("returns NO stats for anyone else, even though the row was read", async () => {
    // The counters are read either way — they drive the Hero tier and the stars for
    // any Sunner. What must not escape is the CARD, whose every label is
    // second-person, and the sent count behind it.
    const view = await getProfileView(target(false));

    expect(view?.stats).toBeNull();
  });

  it("withholds the sent count as null, not 0, on another profile", async () => {
    // `null` and `0` are different answers. A 0 would invite a caller to render
    // "Đã gửi (0)" and reintroduce the leak with the wrong number — `kudos_sent`
    // counts Kudos this person sent ANONYMOUSLY, which no feed will ever show.
    const view = await getProfileView(target(false));

    expect(view?.counts.sent).toBeNull();
  });

  it("still publishes the received count on another profile", async () => {
    // Received is not sensitive: `recipient_id` is never masked, and the feed beside
    // this number lists exactly those Kudos.
    const view = await getProfileView(target(false));

    expect(view?.counts.received).toBe(12);
  });

  it("exposes the sent count on your own profile", async () => {
    const view = await getProfileView(target(true));

    expect(view?.counts.sent).toBe(25);
  });
});

describe("getProfileView — the two reputation scales", () => {
  it("derives the Hero tier from DISTINCT SENDERS", async () => {
    // 6 distinct senders → "rising-hero" (threshold 5), while 6 total Kudos would be
    // below the first hoa-thị threshold. Different denominators, run for real.
    statsRow = { kudos_received: 6, distinct_senders: 6, kudos_sent: 0, hearts_received: 0 };

    const view = await getProfileView(target(true));

    expect(view?.header.heroTier).toBe("rising-hero");
    expect(view?.header.hoaThi).toBe(0);
  });

  it("derives the hoa-thị stars from TOTAL KUDOS RECEIVED", async () => {
    // Swapping the two arguments would read 1 distinct sender as 1 star and 50
    // received as "new-hero" — this is the assertion that catches it.
    statsRow = { kudos_received: 50, distinct_senders: 1, kudos_sent: 0, hearts_received: 0 };

    const view = await getProfileView(target(true));

    expect(view?.header.heroTier).toBe("new-hero");
    expect(view?.header.hoaThi).toBe(3);
  });

  it("gives a Sunner with no Kudos no badge at all", async () => {
    // `null` rather than the lowest tier: having no badge differs from having the
    // first one.
    statsRow = { kudos_received: 0, distinct_senders: 0, kudos_sent: 0, hearts_received: 0 };

    const view = await getProfileView(target(true));

    expect(view?.header.heroTier).toBeNull();
    expect(view?.header.hoaThi).toBe(0);
  });

  it("computes both scales for another Sunner, whose card is withheld", async () => {
    // The relaxation this function exists for: someone else's counters ARE needed, to
    // put the right badge on their hero block.
    statsRow = { kudos_received: 20, distinct_senders: 12, kudos_sent: 3, hearts_received: 1 };

    const view = await getProfileView(target(false));

    expect(view?.header.heroTier).toBe("super-hero");
    expect(view?.header.hoaThi).toBe(2);
    expect(view?.stats).toBeNull();
  });
});

describe("getProfileView — header and badges", () => {
  it("maps the allowed profile columns onto the header", async () => {
    const view = await getProfileView(target(true));

    expect(view?.header).toMatchObject({
      profileId: SELF,
      fullName: "Nguyễn Văn A",
      department: "CTO",
      avatarUrl: null,
    });
  });

  it("tolerates a roster row whose owner has never signed in", async () => {
    profileRow = { id: SELF, full_name: null, avatar_url: null, department: null };

    const view = await getProfileView(target(true));

    expect(view?.header.fullName).toBeNull();
    expect(view?.header.department).toBeNull();
  });

  it("returns the six badge slots, all locked", async () => {
    const view = await getProfileView(target(true));

    expect(view?.badges.map((slot) => slot.slug)).toEqual([...PROFILE_BADGE_SLUGS]);
    expect(view?.badges.every((slot) => !slot.unlocked)).toBe(true);
  });
});

describe("getProfileView — failure modes", () => {
  it("returns null when the profile read fails, so the page can 404", async () => {
    profileError = { message: "connection reset" };

    expect(await getProfileView(target(true))).toBeNull();
  });

  it("returns null when the profile row does not exist", async () => {
    profileRow = null;

    expect(await getProfileView(target(true))).toBeNull();
  });

  it("still renders the header when only the COUNTERS fail to read", async () => {
    // Deliberately not fatal. Losing the whole page over a counter query would be a
    // worse answer than a page with modest numbers on it — and zeroes are what a
    // Sunner with no Kudos sees anyway.
    statsError = { message: "stats unavailable" };
    statsRow = null;

    const view = await getProfileView(target(true));

    expect(view?.header.fullName).toBe("Nguyễn Văn A");
    expect(view?.header.heroTier).toBeNull();
    expect(view?.header.hoaThi).toBe(0);
    expect(view?.counts.received).toBe(0);
    expect(view?.stats?.kudosSent).toBe(0);
  });

  it("keeps the Secret Box counters at 0 — the prize system is deferred", async () => {
    const view = await getProfileView(target(true));

    expect(view?.stats?.secretBoxesOpened).toBe(0);
    expect(view?.stats?.secretBoxesUnopened).toBe(0);
  });
});
