/**
 * Domain types for the Kudos Live Board (MoMorph screen `MaZUn5xHXZ`,
 * Figma node 2940:13431).
 *
 * This module is the contract both tracks agree on: the presentational sections
 * take these shapes as props, and the query modules in `utils/kudos/board-*.ts`
 * return them. It deliberately holds no React and no Supabase import so both
 * sides can depend on it without dragging the other's world along.
 *
 * The write-path types for the "Viết Kudo" modal live in `types/kudos.ts` and
 * are NOT re-exported here — the two paths have genuinely different shapes and
 * collapsing them would force one to carry fields the other cannot fill.
 */

/**
 * Hero tier slug. Must stay in step with two things that already exist:
 * the artwork keys in `components/hero-badge.tsx` (lifted out of
 * `rules-hero-tier-list.tsx`) and `rules.receiver.tiers[].slug` in
 * `locales/{vi,en}/home.json`.
 */
export type HeroTierSlug = "new-hero" | "rising-hero" | "super-hero" | "legend-hero";

/**
 * Hero tier boundaries, keyed on the number of DISTINCT SENDERS who have sent
 * this Sunner a Kudo — "Dựa trên số lượng đồng đội gửi trao Kudos" from the Thể
 * lệ panel. `min` is inclusive; the last tier is open-ended.
 *
 * Ordered ascending. `heroTierFor()` in `utils/kudos/board-hero-tier.ts` walks
 * this from the top down, so the order is load-bearing.
 */
export const HERO_TIER_THRESHOLDS: readonly { slug: HeroTierSlug; min: number }[] = [
  { slug: "new-hero", min: 1 },
  { slug: "rising-hero", min: 5 },
  { slug: "super-hero", min: 10 },
  { slug: "legend-hero", min: 21 },
] as const;

/**
 * "Hoa thị" star boundaries, keyed on TOTAL KUDOS RECEIVED (spec B.3.2/B.3.6).
 *
 * A DIFFERENT denominator from the Hero tiers above — that is not a mistake and
 * not a duplication to be tidied away. The specs describe two reputation
 * displays on two scales, and the locked decision in
 * `plans/260730-1211-kudos-live-board/clarifications.md` is to render both.
 */
export const HOA_THI_THRESHOLDS: readonly number[] = [10, 20, 50] as const;

/** 0-3 stars, matching the three thresholds above. */
export type HoaThiCount = 0 | 1 | 2 | 3;

/**
 * A person as a Kudo card renders them.
 *
 * Every identifying field is nullable because an anonymous Kudo's sender is
 * masked at the database view, not in the UI — `public.kudos_feed` returns NULL
 * for `sender_id`/`sender_name`/`sender_department`. A component that assumes
 * these are present will render "undefined" over a masked sender, so treat the
 * nulls as the normal case rather than an edge one.
 */
export interface BoardPerson {
  id: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  department: string | null;
  heroTier: HeroTierSlug | null;
  hoaThi: HoaThiCount;
}

/** One Kudo as the feed and the highlight carousel render it. */
export interface BoardKudo {
  id: string;
  /** NULL when the Kudo was sent anonymously — render `anonymousName` instead. */
  sender: BoardPerson | null;
  /** The sender's chosen alias, or null to fall back to the generic label. */
  anonymousName: string | null;
  recipient: BoardPerson;
  /** "Danh hiệu" — the Kudo's title line, e.g. "IDOL GIỚI TRẺ". */
  title: string;
  /** Sanitized on the write path by `utils/kudos/sanitize-kudo-html.ts`. */
  bodyHtml: string;
  /** ISO 8601. The card formats it as `HH:mm - MM/DD/YYYY` (spec C.3.4). */
  createdAt: string;
  hashtagLabels: string[];
  /**
   * Ready-to-render signed URLs, already minted server-side — NOT storage paths.
   * Empty when the service key is absent; the gallery must handle that without
   * breaking the card (see `utils/kudos/signed-image-urls.ts`).
   */
  imageUrls: string[];
  heartCount: number;
  heartedByMe: boolean;
  /**
   * False for the Kudo's own sender (spec C.4.1) and for signed-out visitors.
   * The server enforces both regardless; this only drives the disabled state.
   */
  canHeart: boolean;
}

/** The highlight carousel renders the same card shape, ordered by hearts. */
export type HighlightKudo = BoardKudo;

/** One name in the SPOTLIGHT word cloud. `kudosReceived` drives font size. */
export interface SpotlightNode {
  profileId: string;
  fullName: string;
  kudosReceived: number;
  /** Click target — the newest Kudo this Sunner received. */
  latestKudoId: string;
  /** ISO 8601, shown in the hover tooltip alongside the name (spec B.7). */
  latestKudoAt: string;
}

export interface SpotlightData {
  nodes: SpotlightNode[];
  /** The "N KUDOS" headline — every Kudo in the system, not just the nodes. */
  totalKudos: number;
  /** True when the node list was capped, so the UI can say so honestly. */
  truncated: boolean;
}

/**
 * The signed-in visitor's sidebar numbers.
 *
 * The two Secret Box fields are always 0 for now — the prize system is deferred
 * per clarifications.md. They exist so the sidebar can render the design's five
 * rows without inventing a shape that has to change when prizes land.
 */
export interface BoardStats {
  kudosReceived: number;
  kudosSent: number;
  heartsReceived: number;
  secretBoxesOpened: number;
  secretBoxesUnopened: number;
}

/** A row in "10 SUNNER NHẬN QUÀ MỚI NHẤT". Empty until prizes are built. */
export interface PrizeRecipient {
  profileId: string;
  fullName: string;
  avatarUrl: string | null;
  /** e.g. "Nhận được 1 áo phông SAA". */
  prizeLabel: string;
}

/**
 * Page-wide filter state. Both filters are SINGLE-select (spec B.1.1/B.1.2) and
 * apply to the highlight carousel AND the feed at once — selecting either resets
 * the carousel to page 1.
 */
export interface BoardFilters {
  hashtag: string | null;
  department: string | null;
}

export interface FilterOption {
  value: string;
  label: string;
}

export interface BoardFilterOptions {
  /** Official tags first, then the rest alphabetically. */
  hashtags: FilterOption[];
  /** Catalog order (`departments.sort_order`). */
  departments: FilterOption[];
}

/**
 * One keyset page of the feed. `nextCursor` is an opaque token — encode and
 * decode it only through `utils/kudos/board-feed.ts`.
 *
 * Keyset rather than offset because the board is live: rows arriving mid-scroll
 * shift every offset, which shows up as duplicated or skipped cards.
 */
export interface BoardFeedPage {
  items: BoardKudo[];
  nextCursor: string | null;
}

/** How many cards a feed page carries. */
export const BOARD_FEED_PAGE_SIZE = 10;

/** How many cards the highlight carousel shows (spec B.2 — top 5 by hearts). */
export const HIGHLIGHT_KUDO_COUNT = 5;

/** Ceiling on Spotlight nodes, so the cloud cannot grow without bound. */
export const SPOTLIGHT_NODE_CAP = 300;
