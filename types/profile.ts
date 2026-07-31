import type { HeroTierSlug, HoaThiCount } from "./kudos-board";

/**
 * Domain types for the Profile page (MoMorph screen `3FoIx6ALVb`, Figma node
 * `362:5037`).
 *
 * The contract both sides of the page agree on: the presentational components in
 * `app/profile/components/` take these shapes as props, and the query modules in
 * `utils/profile/*` return them. No React and no Supabase import here, so neither
 * side drags the other's world along — the same split `types/kudos-board.ts` makes.
 *
 * ONE ROUTE, TWO FACES. `/profile` renders the signed-in viewer; `/profile?id=…`
 * renders another Sunner. The distinction is carried by exactly one field —
 * `ProfileView.stats`, which is `null` for anyone but the caller — so the page has
 * a single branch rather than an `isSelf` flag threaded through five components
 * that could each read it differently.
 */

/**
 * Which direction of the KUDOS feed is showing.
 *
 * `"sent"` is CALLER-ONLY, and that is a privacy decision rather than a UI
 * preference. `public.kudos_feed` masks `sender_id` for anonymous Kudos, but
 * `profile_kudos_stats.kudos_sent` counts them — so "Đã gửi (25)" above 20 cards
 * on a stranger's page would publish how many Kudos they sent anonymously.
 * Other Sunners' profiles therefore offer no Sent option at all: the leak is
 * closed by removing the surface, not by fixing up the count.
 * See `plans/260731-1423-profile-page/clarifications.md`.
 */
export type ProfileKudosDirection = "received" | "sent";

/**
 * The 6 collectible SAA badge slots, in the design's order (items B2–B7).
 *
 * These are the SAME slugs `components/rules-badge-grid.tsx` keys its artwork on
 * and the same ones `rules.sender.badges[].slug` uses in `locales/{vi,en}/home.json`.
 * Kept as one list rather than re-typed per surface so the Thể lệ panel and this
 * page cannot disagree about which badges exist.
 */
export const PROFILE_BADGE_SLUGS: readonly string[] = [
  "revival",
  "touch-of-light",
  "stay-gold",
  "flow-to-horizon",
  "beyond-the-boundary",
  "root-further",
] as const;

/** One circle in "Bộ sưu tập icon" — grey until `unlocked`. */
export interface ProfileBadgeSlot {
  slug: string;
  /**
   * Always `false` today. Badges are awarded through the Secret Box, which is
   * deferred alongside the board sidebar's prize rows — see
   * `utils/profile/profile-badges.ts` for the one comment that owns that story.
   */
  unlocked: boolean;
}

/**
 * The hero block, for ANY Sunner — the caller or someone else.
 *
 * Nullable name and department because `public.profiles` allows both to be blank
 * for a roster row whose owner has never signed in. A component that assumes they
 * are present renders "undefined" across the top of the page.
 */
export interface ProfileHeader {
  profileId: string;
  fullName: string | null;
  department: string | null;
  avatarUrl: string | null;
  /** From `heroTierFor(distinct_senders)`. `null` below the first threshold. */
  heroTier: HeroTierSlug | null;
  /** From `hoaThiFor(kudos_received)`. A different denominator, by design. */
  hoaThi: HoaThiCount;
}

/**
 * The "Thống kê" card (`mms_B`). CALLER-ONLY.
 *
 * Structurally a superset of `BoardStats`, but deliberately its own type: every
 * label on this card is second-person ("Số Kudos **bạn** nhận được"), which is
 * what makes the card meaningless on someone else's profile and is why the whole
 * block is replaced by a write-Kudo bar there.
 *
 * The two Secret Box counters are always 0 — the prize system is deferred, and
 * `utils/kudos/board-stats.ts` holds the same deferral for the board sidebar.
 * They exist so the design's five rows can render without inventing a shape that
 * has to change when prizes land.
 */
export interface ProfileStats {
  kudosReceived: number;
  kudosSent: number;
  heartsReceived: number;
  secretBoxesOpened: number;
  secretBoxesUnopened: number;
}

/**
 * The deferred moderation state on a Kudo card (`mms_D.3.1_Status`, the orange
 * "Spam" chip).
 *
 * `"none"` is the only value the app can produce: there is no moderation model
 * anywhere in the schema or the specs. The field is typed rather than omitted so
 * the chip can light up later without reshaping the card — the same treatment the
 * Secret Box got, and for the same reason. NEVER rendered today.
 */
export type ProfileKudoStatus = "none" | "spam";

/**
 * Everything the page needs about the Sunner being viewed.
 *
 * `stats === null` is the ONE signal that separates the two faces of the route.
 * `app/profile/profile-screen.tsx` branches on it once — stats card or write bar —
 * so "am I looking at myself?" is answered by data rather than re-derived in
 * three components that could drift apart.
 */
export interface ProfileView {
  header: ProfileHeader;
  /** `null` for anyone but the caller. See the note above. */
  stats: ProfileStats | null;
  badges: ProfileBadgeSlot[];
  /**
   * The dropdown's counts. `sent` is `null` on another Sunner's profile — not 0,
   * because the label is absent there rather than showing zero.
   */
  counts: {
    received: number;
    sent: number | null;
  };
}

/** Which profile the request is asking for, and whether it is the caller's own. */
export interface ProfileTarget {
  profileId: string;
  /**
   * True when no `?id` was given, and also when `?id` names the caller — a self
   * `?id` canonicalizes to the self view rather than rendering a stranger's
   * version of your own page.
   */
  isSelf: boolean;
}
