"use server";

import type { BoardFeedPage, BoardFilters } from "@/types/kudos-board";
import { createClient } from "@/utils/supabase/server";
import { getBoardFeed } from "@/utils/kudos/board-feed";
import { getViewerProfileId } from "@/utils/kudos/board-viewer";

/**
 * The heart toggle (spec C.4.1, test cases 7a7ec63e / 63645b03 / 91e102ba).
 *
 * A Server Action rather than a client-side insert for one concrete reason: the
 * heart's WEIGHT comes from `public.heart_special_days`, which no client role holds
 * any privilege on. Only `public.heart_multiplier_for_today()` can read it, and
 * that is granted to `authenticated` alone.
 *
 * Note what this action does NOT accept: a profile id. The actor is derived from
 * the session every time. A client-supplied identity is exactly the forgery the RLS
 * policies exist to stop, so accepting one would hand back the guarantee at the
 * front door.
 */

/**
 * The next page of the ALL KUDOS feed, for infinite scroll.
 *
 * A Server Action rather than a route handler so the reader goes through exactly
 * the same `getBoardFeed` the initial server render used — same filters, same
 * keyset ordering, same server-minted image URLs. A second fetch path would be a
 * second place for the anonymity masking and the signing rules to be got wrong.
 *
 * The cursor is opaque and validated by `decodeFeedCursor`, which returns page 1
 * for anything malformed rather than throwing.
 */
export async function loadMoreBoardFeed(
  filters: BoardFilters,
  cursor: string | null,
): Promise<BoardFeedPage> {
  return getBoardFeed({ filters, cursor });
}

export type ToggleHeartResult =
  | { ok: true; hearted: boolean; heartCount: number }
  | { ok: false; reason: "unauthenticated" | "own-kudo" | "not-found" | "failed" };

/**
 * Add or withdraw the caller's heart on `kudoId`, and return the authoritative
 * count.
 *
 * The count is re-read from `kudos_feed` rather than computed client-side. On an
 * event screen many people heart the same Kudo within seconds, so a client that
 * increments its own number drifts within moments; the server's answer is the one
 * that matches the database.
 */
export async function toggleHeart(kudoId: string): Promise<ToggleHeartResult> {
  if (!kudoId) return { ok: false, reason: "not-found" };

  const viewerProfileId = await getViewerProfileId();
  if (!viewerProfileId) {
    // Either no session, or a session whose email never earned a roster row. Both
    // are refused here rather than trusted to have been caught at the trigger.
    return { ok: false, reason: "unauthenticated" };
  }

  const supabase = await createClient();

  // Does this Kudo exist, and did the caller write it?
  //
  // Read through `kudos_feed`, not `public.kudos` — the base table's select policy
  // is author-only, so querying it would return a row for the caller's own Kudos
  // and nothing for anyone else's, which is exactly backwards for an existence
  // check.
  const { data: kudo, error: lookupError } = await supabase
    .from("kudos_feed")
    .select("id, sender_id, is_anonymous")
    .eq("id", kudoId)
    .maybeSingle();

  if (lookupError) {
    console.error("[kudos-board] heart lookup failed: %s", lookupError.message);
    return { ok: false, reason: "failed" };
  }
  if (!kudo) return { ok: false, reason: "not-found" };

  // The cheap, honest refusal for a SIGNED Kudo. For an anonymous one `sender_id`
  // is masked and we genuinely cannot tell — the RLS policy on `kudo_hearts` can,
  // because it compares against the real `public.kudos.sender_id`. So the insert
  // below is allowed to be attempted and refused there. Deliberately not
  // "optimised" by unmasking the sender first.
  if (!kudo.is_anonymous && kudo.sender_id === viewerProfileId) {
    return { ok: false, reason: "own-kudo" };
  }

  // Is the heart already there? This decides toggle direction.
  const { data: existing, error: existingError } = await supabase
    .from("kudo_hearts")
    .select("kudo_id")
    .eq("kudo_id", kudoId)
    .eq("profile_id", viewerProfileId)
    .maybeSingle();

  if (existingError) {
    console.error("[kudos-board] heart state lookup failed: %s", existingError.message);
    return { ok: false, reason: "failed" };
  }

  let hearted: boolean;

  if (existing) {
    const { error } = await supabase
      .from("kudo_hearts")
      .delete()
      .eq("kudo_id", kudoId)
      .eq("profile_id", viewerProfileId);

    if (error) {
      console.error("[kudos-board] withdrawing a heart failed: %s", error.message);
      return { ok: false, reason: "failed" };
    }
    hearted = false;
  } else {
    const { data: multiplier, error: multiplierError } = await supabase.rpc(
      "heart_multiplier_for_today",
    );

    if (multiplierError) {
      // Refuse rather than silently crediting 1. Guessing the weight is how the
      // special-day accounting quietly goes wrong, and the clawback depends on the
      // stored value being right.
      console.error("[kudos-board] could not resolve today's heart multiplier: %s", multiplierError.message);
      return { ok: false, reason: "failed" };
    }

    const { error } = await supabase.from("kudo_hearts").insert({
      kudo_id: kudoId,
      profile_id: viewerProfileId,
      weight: (multiplier as number | null) ?? 1,
    });

    if (error) {
      // 23505 — the composite PK. A double-click, or two tabs: the heart already
      // exists, which is the state the caller wanted. Report success rather than an
      // error the user cannot act on (test case 91e102ba).
      if (error.code === "23505") {
        hearted = true;
      } else if (error.code === "42501") {
        // RLS refused it. On a signed Kudo the check above already caught this, so
        // reaching here means an ANONYMOUS Kudo the caller sent — the one case the
        // masked row could not reveal.
        return { ok: false, reason: "own-kudo" };
      } else {
        console.error("[kudos-board] placing a heart failed: %s", error.message);
        return { ok: false, reason: "failed" };
      }
    } else {
      hearted = true;
    }
  }

  const { data: counted, error: countError } = await supabase
    .from("kudos_feed")
    .select("heart_count")
    .eq("id", kudoId)
    .maybeSingle();

  if (countError) {
    console.error("[kudos-board] re-reading the heart count failed: %s", countError.message);
    return { ok: false, reason: "failed" };
  }

  return { ok: true, hearted, heartCount: counted?.heart_count ?? 0 };
}
