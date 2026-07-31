import "server-only";

import type { ProfileTarget, ProfileView } from "@/types/profile";
import { createClient } from "@/utils/supabase/server";
import { heroTierFor, hoaThiFor } from "@/utils/kudos/board-hero-tier";
import { profileBadgeSlots } from "./profile-badges";

/**
 * Everything the profile header, stats card and badge row read.
 *
 * WHY THIS IS NOT `getBoardStats()`. That function refuses, in its own docblock, to
 * take a profile id from a request — "the sidebar showing someone else's numbers
 * would be a bug in the shape of a feature". This page legitimately needs another
 * Sunner's counters to compute their Hero tier and hoa-thị stars, so it gets its
 * own function, and THIS IS THE ONLY PLACE that relaxation lives. Keeping it to one
 * named function is what stops it spreading by copy-paste into the sidebar, where
 * the original refusal is still correct.
 *
 * The relaxation is safe on three specific grounds, all of which must hold:
 *   1. `profile_kudos_stats` carries COUNTS, not identities — no row in it names
 *      anyone, and the anonymous-sender masking lives in `kudos_feed`, untouched.
 *   2. It is already granted to `authenticated` (and to `anon`, for the public
 *      board), so this reads nothing a Sunner could not read directly.
 *   3. `/profile` is session-gated — absent from `PUBLIC_ROUTES` in `proxy.ts`.
 * If any of those changes, re-read this comment before keeping the function.
 *
 * What is NOT relaxed: the `stats` CARD stays caller-only, because every one of its
 * labels is second-person ("Số Kudos bạn nhận được"). See `types/profile.ts`.
 */

/** The columns the client grant on `public.profiles` actually allows. */
const PROFILE_COLUMNS = "id, full_name, avatar_url, department";

interface ProfileRow {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  department: string | null;
}

interface StatsRow {
  kudos_received: number;
  distinct_senders: number;
  kudos_sent: number;
  hearts_received: number;
}

/**
 * Load the viewed Sunner's header, counters and badge slots.
 *
 * Returns `null` when the profile row cannot be read at all, which the page turns
 * into a 404. A failed STATS read is different and deliberately not fatal: the
 * header still renders with no badge and no stars, which is the same thing a
 * Sunner with zero Kudos sees. Losing the whole page over a counter query would be
 * a worse answer than a page with modest numbers on it.
 *
 * Two round trips, issued together — the profile row and the counters are
 * independent, and one slow read should not wait on the other.
 */
export async function getProfileView(target: ProfileTarget): Promise<ProfileView | null> {
  const supabase = await createClient();

  const [profileResult, statsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", target.profileId)
      .maybeSingle<ProfileRow>(),
    supabase
      .from("profile_kudos_stats")
      .select("kudos_received, distinct_senders, kudos_sent, hearts_received")
      .eq("profile_id", target.profileId)
      .maybeSingle<StatsRow>(),
  ]);

  if (profileResult.error) {
    console.error("[profile] profile read failed: %s", profileResult.error.message);
    return null;
  }
  if (!profileResult.data) return null;

  if (statsResult.error) {
    console.error("[profile] stats read failed: %s", statsResult.error.message);
  }

  // A profile with no Kudos at all has no `profile_kudos_stats` row to find only if
  // the view were an inner join — it is not, it left-joins from `profiles` and
  // coalesces to 0. `?? 0` covers the read having failed above, not a missing row.
  const stats = statsResult.data;
  const kudosReceived = stats?.kudos_received ?? 0;
  const kudosSent = stats?.kudos_sent ?? 0;

  const row = profileResult.data;

  return {
    header: {
      profileId: row.id,
      fullName: row.full_name,
      department: row.department,
      avatarUrl: row.avatar_url,
      // Both reputation scales come from the SAME pure helpers the board card and
      // the sidebar use. Re-deriving the thresholds here is how this page would end
      // up putting a different badge on the same person than `/kudos` does.
      heroTier: heroTierFor(stats?.distinct_senders ?? 0),
      hoaThi: hoaThiFor(kudosReceived),
    },

    // CALLER-ONLY. `null` is the single signal the page branches on — stats card
    // for you, write-Kudo bar for anyone else.
    stats: target.isSelf
      ? {
          kudosReceived,
          kudosSent,
          heartsReceived: stats?.hearts_received ?? 0,
          // Deferred, exactly as `utils/kudos/board-stats.ts` defers them for the
          // board sidebar: there is no Secret Box model and no design for the gift
          // dialog. These stay 0 and the button renders disabled — the honest
          // version of "not built yet", rather than inventing numbers or hiding
          // rows the design shows.
          secretBoxesOpened: 0,
          secretBoxesUnopened: 0,
        }
      : null,

    badges: profileBadgeSlots(),

    counts: {
      received: kudosReceived,
      // `null`, not 0. On another Sunner's profile the Sent option is ABSENT — the
      // count would publish how many Kudos they sent anonymously, since
      // `kudos_sent` counts masked rows that no feed will ever show. A 0 here would
      // invite a caller to render "Đã gửi (0)" and reintroduce the leak with the
      // wrong number.
      sent: target.isSelf ? kudosSent : null,
    },
  };
}
