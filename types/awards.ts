// Award data shapes. `AwardCard` is the i18n-carried text-only record (used
// inside the home locale bundle); `AwardCardData` is the fuller shape the
// presentational <AwardCard> component renders (adds image + link fields).
// `AwardDetail` is the richer record behind the `/awards` page.

/**
 * The six award slugs, frozen because `app/(home)/components/awards-section.tsx`
 * deep-links to `/awards#${slug}`. The `/awards` page must render card anchors
 * with exactly these ids or those homepage links break silently.
 */
export const AWARD_SLUGS = [
  "top-talent",
  "top-project",
  "top-project-leader",
  "best-manager",
  "signature-2025-creator",
  "mvp",
] as const;

export type AwardSlug = (typeof AWARD_SLUGS)[number];

/**
 * One prize tier. Most awards have a single entry; "Signature 2025 - Creator"
 * carries two (individual vs. team), which is why this is a list on
 * `AwardDetail` rather than a lone string.
 */
export interface AwardPrize {
  /** Formatted money string as it appears in the design, e.g. "7.000.000 VNĐ". */
  value: string;
  /** Qualifier under the value, e.g. "cho mỗi giải thưởng" / "cho giải cá nhân". */
  note?: string;
}

/** How many are awarded, and the unit they are counted in. */
export interface AwardQuantity {
  /** Zero-padded exactly as the design shows it, e.g. "10", "02". */
  value: string;
  /** e.g. "Cá nhân", "Tập thể", "Cá nhân hoặc tập thể". */
  unit: string;
}

/** Full award record rendered as one card on the `/awards` page. */
export interface AwardDetail {
  slug: AwardSlug;
  title: string;
  /** One entry per paragraph — MVP's copy spans several. */
  description: string[];
  quantity: AwardQuantity;
  prizes: AwardPrize[];
}

export interface AwardCard {
  /** Stable key, e.g. "top-talent". */
  slug: string;
  title: string;
  description: string;
}

export interface AwardCardData {
  /** Stable key, e.g. "top-talent". */
  id: string;
  title: string;
  description: string;
  /** Stylized award-name graphic (e.g. "award-name-top-talent.png"). */
  nameImageSrc: string;
  nameImageWidth: number;
  nameImageHeight: number;
  href: string;
}
