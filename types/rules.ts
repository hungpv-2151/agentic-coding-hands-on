// "Thể lệ" (rules) panel content shapes — MoMorph screen b1Filzi9i6,
// Figma node 3204:6051. These describe the i18n-carried text of the panel;
// the badge and hero-tier artwork is raster (name baked into the graphic),
// so the `name` fields here serve as alt text and keep their design casing.

/** One Hero tier row: artwork + how many Kudos earn it + what it means. */
export interface RulesHeroTier {
  /** Stable key, e.g. "new-hero". */
  slug: string;
  /** Tier name as printed on the artwork, e.g. "New Hero". */
  name: string;
  /** Qualifying condition, e.g. "Có 1-4 người gửi Kudos cho bạn". */
  condition: string;
  description: string;
}

/** One collectible SAA badge, e.g. "REVIVAL". */
export interface RulesBadge {
  /** Stable key, e.g. "revival". */
  slug: string;
  /** Badge name as printed on the artwork. */
  name: string;
}

export interface RulesPanelContent {
  title: string;
  /** "NGƯỜI NHẬN KUDOS" section — Hero badges earned by receiving Kudos. */
  receiver: {
    heading: string;
    description: string;
    tiers: RulesHeroTier[];
  };
  /** "NGƯỜI GỬI KUDOS" section — the 6 collectible icons. */
  sender: {
    heading: string;
    description: string;
    badges: RulesBadge[];
    note: string;
  };
  /** "KUDOS QUỐC DÂN" section. */
  national: {
    heading: string;
    description: string;
  };
  close: string;
  writeKudos: string;
}
