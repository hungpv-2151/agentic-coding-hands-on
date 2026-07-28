import Image from "next/image";
import type { RulesHeroTier } from "@/types/rules";

interface RulesHeroTierListProps {
  heading: string;
  description: string;
  tiers: RulesHeroTier[];
}

const HERO_ART: Record<string, { src: string; width: number; height: number }> = {
  "new-hero": { src: "/assets/images/hero-badge-new.png", width: 126, height: 22 },
  "rising-hero": { src: "/assets/images/hero-badge-rising.png", width: 110, height: 20 },
  "super-hero": { src: "/assets/images/hero-badge-super.png", width: 109, height: 19 },
  "legend-hero": { src: "/assets/images/hero-badge-legend.png", width: 110, height: 20 },
};

/**
 * "NGƯỜI NHẬN KUDOS" group (Figma node 3204:6131 "Người nhận") — 4 Hero
 * tiers. Each tier's pill artwork is a flattened Figma export (name baked
 * into the graphic via `mm_media_*`), so only the alt text comes from props.
 */
export function RulesHeroTierList({ heading, description, tiers }: RulesHeroTierListProps) {
  return (
    // mm:3204:6131
    <div className="flex flex-col gap-4">
      {/* mm:3204:6132 */}
      <h3 className="text-[22px] leading-7 font-bold text-gold">{heading}</h3>
      {/* mm:3204:6133 */}
      <p className="text-justify text-base leading-6 tracking-[0.5px] text-white">{description}</p>

      {tiers.map((tier) => {
        const art = HERO_ART[tier.slug];
        return (
          // mm:3204:6161 (repeated per tier)
          <div key={tier.slug} className="flex flex-col gap-[6px]">
            <div className="flex items-center gap-2">
              {art && (
                <Image
                  src={art.src}
                  alt={tier.name}
                  width={art.width}
                  height={art.height}
                  className="h-[22px] w-auto"
                />
              )}
              <span className="text-base leading-6 tracking-[0.5px] text-white">{tier.condition}</span>
            </div>
            <p className="text-justify text-sm leading-5 tracking-[0.1px] text-white">{tier.description}</p>
          </div>
        );
      })}
    </div>
  );
}
