import { PROFILE_BADGE_SLUGS, type ProfileBadgeSlot } from "@/types/profile";

/**
 * The 6 slots in "Bộ sưu tập icon" (design items B2–B7).
 *
 * Pure, with no Supabase and no React import, for the same reason
 * `utils/kudos/board-hero-tier.ts` is: it is the only place the slot list is
 * turned into render state, and a table of inputs tests it better than a database
 * would.
 */

/**
 * Map the collectible badge list to render state.
 *
 * `unlockedSlugs` is ALWAYS `[]` today. Badges are awarded through the Secret Box,
 * which is deferred exactly as the board sidebar's prize rows are — see
 * `utils/kudos/board-stats.ts`, which holds the other half of the same deferral so
 * the two stay one story rather than two independent-looking gaps.
 *
 * The parameter exists rather than the function hardcoding six grey circles
 * because the deferral is about the SOURCE, not the shape: when the Secret Box
 * lands, only the caller changes. A version that returned a fixed grey list would
 * have to be rewritten, and every test written against it would have been
 * asserting the deferral instead of the mapping.
 *
 * Order comes from `PROFILE_BADGE_SLUGS`, not from `unlockedSlugs` — the design
 * lays the six circles out in a fixed order, so unlocking one must not move it.
 * An unknown slug in `unlockedSlugs` is ignored rather than appended: it would
 * render as a seventh circle with no artwork.
 */
export function profileBadgeSlots(unlockedSlugs: string[] = []): ProfileBadgeSlot[] {
  const unlocked = new Set(unlockedSlugs);

  return PROFILE_BADGE_SLUGS.map((slug) => ({
    slug,
    unlocked: unlocked.has(slug),
  }));
}
