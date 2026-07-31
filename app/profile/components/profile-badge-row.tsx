import Image from "next/image";
import type { ProfileBadgeSlot } from "@/types/profile";

export interface ProfileBadgeRowProps {
  heading: string;
  badges: ProfileBadgeSlot[];
}

// Same 6 exports `RulesBadgeGrid` (components/rules-badge-grid.tsx) keys on —
// this row deliberately reuses the artwork rather than shipping a second copy.
const BADGE_ART: Record<string, string> = {
  revival: "/assets/images/badge-revival.png",
  "touch-of-light": "/assets/images/badge-touch-of-light.png",
  "stay-gold": "/assets/images/badge-stay-gold.png",
  "flow-to-horizon": "/assets/images/badge-flow-to-horizon.png",
  "beyond-the-boundary": "/assets/images/badge-beyond-the-boundary.png",
  "root-further": "/assets/images/badge-root-further.png",
};

/**
 * "Bộ sưu tập icon của tôi" (Figma `mms_A.3_Huy Hiệu`, node 362:5064) — the 6
 * collectible SAA badge circles (`mms_B2`..`mms_B7`, nodes 362:5066-362:5071,
 * each a `737:20452` instance). `badges` comes straight from
 * `utils/profile/profile-badges.ts`'s `profileBadgeSlots()`, which fixes the
 * order to `PROFILE_BADGE_SLUGS` regardless of `unlocked`.
 *
 * Every circle in the design today is a flat dark placeholder (Secret Box is
 * deferred, so nothing is ever unlocked — clarifications.md). Per this
 * phase's integration contract, `unlocked: false` still renders the real
 * badge art, desaturated, rather than the design's empty circle — the row
 * reads as "6 badges you haven't earned yet", not "6 blank holes", and needs
 * no further change the day the Secret Box ships and some slugs unlock.
 */
export function ProfileBadgeRow({ heading, badges }: ProfileBadgeRowProps) {
  return (
    // mm:362:5064
    <div className="flex flex-col items-center gap-4">
      {/* mm:362:5065 (Danh hiệu) */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        {badges.map((badge) => {
          const src = BADGE_ART[badge.slug];
          return (
            // mm:362:5066 (repeated per badge)
            <div
              key={badge.slug}
              className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#323231]"
            >
              {src && (
                <Image
                  src={src}
                  alt=""
                  width={64}
                  height={64}
                  className={`h-full w-full object-cover ${badge.unlocked ? "" : "opacity-50 grayscale"}`}
                />
              )}
            </div>
          );
        })}
      </div>
      {/* mm:3053:10052 */}
      <p className="text-center text-base leading-6 font-bold text-white sm:text-[22px] sm:leading-7">
        {heading}
      </p>
    </div>
  );
}
