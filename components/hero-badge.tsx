import Image from "next/image";

/**
 * Hero tier badge artwork — lifted out of `rules-hero-tier-list.tsx` (which
 * still imports it from here) so the Kudos board cards
 * (`app/kudos/components/kudo-post-person.tsx`) can render the same four
 * tier graphics next to a sender/recipient name. Each tier's pill is a
 * flattened Figma export (the tier name is baked into the graphic), so only
 * alt text is supplied by callers.
 *
 * Keyed by plain `string` rather than `HeroTierSlug` (`types/kudos-board.ts`)
 * so `RulesHeroTier.slug` (`types/rules.ts`, also a plain `string`) can index
 * it without a cast — the two callers predate a shared union type and
 * unifying them is out of scope for this change.
 */
export const HERO_ART: Record<string, { src: string; width: number; height: number }> = {
  "new-hero": { src: "/assets/images/hero-badge-new.png", width: 126, height: 22 },
  "rising-hero": { src: "/assets/images/hero-badge-rising.png", width: 110, height: 20 },
  "super-hero": { src: "/assets/images/hero-badge-super.png", width: 109, height: 19 },
  "legend-hero": { src: "/assets/images/hero-badge-legend.png", width: 110, height: 20 },
};

interface HeroBadgeProps {
  /** Tier slug, e.g. `"new-hero"`. Unknown slugs render nothing. */
  slug: string;
  alt: string;
  /** Defaults to the card-sized rendering (Figma node `3106:17694`, 19px tall). */
  className?: string;
}

/** One tier's artwork at a caller-chosen render height, native aspect ratio. */
export function HeroBadge({ slug, alt, className = "h-[19px] w-auto" }: HeroBadgeProps) {
  const art = HERO_ART[slug];
  if (!art) return null;

  return <Image src={art.src} alt={alt} width={art.width} height={art.height} className={className} />;
}
