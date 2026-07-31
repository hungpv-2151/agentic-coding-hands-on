import {
  HERO_TIER_THRESHOLDS,
  HOA_THI_THRESHOLDS,
  type HeroTierSlug,
  type HoaThiCount,
} from "@/types/kudos-board";

/**
 * The two reputation scales the Live Board card renders, as pure functions.
 *
 * Pure on purpose: these are the only place the thresholds are interpreted, they
 * are used by both the feed mapper and the sidebar, and keeping them free of any
 * Supabase or React import means they can be unit-tested against a table of
 * inputs rather than against a database.
 *
 * The thresholds themselves live in `types/kudos-board.ts` so the UI and the
 * queries cannot drift apart.
 */

/**
 * Hero badge tier, keyed on how many DIFFERENT colleagues have sent this Sunner a
 * Kudo — "Dựa trên số lượng đồng đội gửi trao Kudos" from the Thể lệ panel.
 *
 * Returns `null` below the first threshold: a Sunner with no Kudos has no badge,
 * which is different from having the lowest badge.
 */
export function heroTierFor(distinctSenders: number): HeroTierSlug | null {
  if (!Number.isFinite(distinctSenders) || distinctSenders < 1) return null;

  // Walk from the top so the highest satisfied threshold wins. HERO_TIER_THRESHOLDS
  // is documented as ascending, which is what makes this reverse walk correct.
  for (let i = HERO_TIER_THRESHOLDS.length - 1; i >= 0; i -= 1) {
    if (distinctSenders >= HERO_TIER_THRESHOLDS[i].min) {
      return HERO_TIER_THRESHOLDS[i].slug;
    }
  }

  return null;
}

/**
 * "Hoa thị" star count, keyed on TOTAL Kudos received (spec B.3.2/B.3.6 —
 * 10 / 20 / 50).
 *
 * A DIFFERENT denominator from `heroTierFor` above. That is not a duplication to
 * be tidied away: the specs describe two reputation displays on two scales, and
 * the locked decision is to render both. Anyone tempted to collapse them should
 * read the clarifications entry first.
 */
export function hoaThiFor(kudosReceived: number): HoaThiCount {
  if (!Number.isFinite(kudosReceived) || kudosReceived < 1) return 0;

  let stars = 0;
  for (const threshold of HOA_THI_THRESHOLDS) {
    if (kudosReceived >= threshold) stars += 1;
  }

  // HOA_THI_THRESHOLDS has three entries, so `stars` is 0-3 by construction. The
  // clamp keeps the return type honest if a fourth threshold is ever added
  // without widening HoaThiCount.
  return Math.min(stars, 3) as HoaThiCount;
}
