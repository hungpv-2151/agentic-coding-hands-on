import "server-only";

import { createClient } from "@/utils/supabase/server";

/**
 * Who is looking at the board.
 *
 * The Live Board is a PUBLIC route, so "nobody" is a normal answer rather than an
 * error — every caller here has to cope with `null`. That is the whole reason this
 * lives in its own module: the feed, the stats and the heart action all need the
 * same answer, and each one getting it slightly differently is how a signed-out
 * visitor ends up seeing a 500 on one section and an empty state on another.
 */

/**
 * The caller's roster profile id, or `null` when there is no session.
 *
 * `profiles.id` is NOT the auth user id — a roster row exists before its owner
 * ever signs in, so it owns its own id and gains `user_id` on first login. That
 * indirection is why this goes through the `current_profile_id` RPC rather than
 * reading `user.id`: they are different values, and confusing them means every
 * ownership comparison silently matches nobody.
 *
 * Also `null` for a session whose email never earned a roster row — a non-Sun
 * address that slipped past the callback. Such a caller is signed in but cannot
 * participate, and the database refuses them anyway.
 */
export async function getViewerProfileId(): Promise<string | null> {
  const supabase = await createClient();

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase.rpc("current_profile_id");
    if (error) {
      console.error("[kudos-board] current_profile_id failed: %s", error.message);
      return null;
    }

    return (data as string | null) ?? null;
  } catch (err) {
    // `getUser()` rejects when Supabase is unreachable. The board is public and
    // must still render — the same guard `/awards` uses around its own auth read.
    console.error("[kudos-board] could not resolve the viewer:", err);
    return null;
  }
}

/**
 * Which of `kudoIds` the viewer has already hearted.
 *
 * One query for a whole page rather than one per card. Returns an empty set for a
 * signed-out viewer without asking the database anything.
 */
export async function getHeartedKudoIds(
  viewerProfileId: string | null,
  kudoIds: string[],
): Promise<Set<string>> {
  if (!viewerProfileId || kudoIds.length === 0) return new Set();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("kudo_hearts")
    // `weight` is withheld from client grants — selecting it would fail the whole
    // query. Only the two key columns are needed to answer "did I heart this?".
    .select("kudo_id")
    .eq("profile_id", viewerProfileId)
    .in("kudo_id", kudoIds);

  if (error) {
    // Degrade to "hearted nothing": the hearts still render with their true
    // counts, only the viewer's own filled/unfilled state is lost.
    console.error("[kudos-board] could not read the viewer's hearts: %s", error.message);
    return new Set();
  }

  return new Set((data ?? []).map((row) => row.kudo_id as string));
}
