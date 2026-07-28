import Image from "next/image";
import type { RulesBadge } from "@/types/rules";

interface RulesBadgeGridProps {
  heading: string;
  description: string;
  badges: RulesBadge[];
  note: string;
}

// Every badge circle exports at a uniform 80x64 (Figma "Huy hiệu" frame is a
// fixed 64px circle centered in an 80px-wide instance). The printed name
// below each circle is a sibling text layer, not baked into the artwork —
// rendered separately from `badge.name` so it stays true text, not a raster.
const BADGE_ART: Record<string, string> = {
  revival: "/assets/images/badge-revival.png",
  "touch-of-light": "/assets/images/badge-touch-of-light.png",
  "stay-gold": "/assets/images/badge-stay-gold.png",
  "flow-to-horizon": "/assets/images/badge-flow-to-horizon.png",
  "beyond-the-boundary": "/assets/images/badge-beyond-the-boundary.png",
  "root-further": "/assets/images/badge-root-further.png",
};

/**
 * "NGƯỜI GỬI KUDOS" heading/description + the 6 collectible SAA badges
 * (Figma node 3204:6079 "Danh sách huy hiệu", laid out as 2 rows of 3 with
 * `justify-between`) + the trailing payoff note.
 */
export function RulesBadgeGrid({ heading, description, badges, note }: RulesBadgeGridProps) {
  const rows = [badges.slice(0, 3), badges.slice(3, 6)];

  return (
    <div className="flex flex-col gap-4">
      {/* mm:3204:6077 */}
      <h3 className="text-[22px] leading-7 font-bold text-gold">{heading}</h3>
      {/* mm:3204:6078 */}
      <p className="text-justify text-base leading-6 tracking-[0.5px] text-white">{description}</p>

      {/* mm:3204:6079 / mm:3204:6080 */}
      <div className="flex flex-col gap-4 px-12">
        {rows.map((row, index) => (
          <div key={index} className="flex items-start justify-between">
            {row.map((badge) => {
              const src = BADGE_ART[badge.slug];
              return (
                // mm:3204:6082 (repeated per badge). An unmapped slug drops the
                // artwork only — the name still renders, so a bad locale entry
                // shows up as a missing icon instead of a vanished badge.
                <div key={badge.slug} className="flex w-20 flex-col items-center gap-2">
                  {src && <Image src={src} alt="" width={80} height={64} className="h-16 w-20" />}
                  <span className="text-center text-[11px] leading-4 font-bold tracking-[0.5px] text-white">
                    {badge.name}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* mm:3204:6089 */}
      <p className="text-justify text-base leading-6 tracking-[0.5px] text-white">{note}</p>
    </div>
  );
}
