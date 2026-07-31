import "server-only";

import type { BoardStats, PrizeRecipient } from "@/types/kudos-board";
import { createClient } from "@/utils/supabase/server";
import { getViewerProfileId } from "./board-viewer";

/**
 * The sidebar's personal numbers (spec D.1) and its prize leaderboard (spec D.3).
 */

/**
 * The signed-in viewer's own counters, or `null` when signed out.
 *
 * `null` rather than a zeroed object, because the two states must look different:
 * the sidebar renders an em dash for "we do not know who you are" and a real `0`
 * for "you have not received any Kudos yet". Collapsing them would tell every
 * signed-out visitor at the event that they have zero Kudos.
 *
 * Reads only the CALLER's row. `profile_kudos_stats` is world-readable (it carries
 * counts, not identities), but this function never takes a profile id from a
 * request — the sidebar showing someone else's numbers would be a bug in the
 * shape of a feature.
 */
export async function getBoardStats(): Promise<BoardStats | null> {
  const viewerProfileId = await getViewerProfileId();
  if (!viewerProfileId) return null;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profile_kudos_stats")
    .select("kudos_received, kudos_sent, hearts_received")
    .eq("profile_id", viewerProfileId)
    .maybeSingle();

  if (error) {
    console.error("[kudos-board] stats query failed: %s", error.message);
    return null;
  }

  return {
    kudosReceived: data?.kudos_received ?? 0,
    kudosSent: data?.kudos_sent ?? 0,
    heartsReceived: data?.hearts_received ?? 0,
    // Deferred per plans/260730-1211-kudos-live-board/clarifications.md: there is
    // no Secret Box model and no design for the gift dialog. These stay 0 and the
    // sidebar renders its button disabled — the honest version of "not built yet",
    // as opposed to inventing numbers or hiding rows the design shows.
    secretBoxesOpened: 0,
    secretBoxesUnopened: 0,
  };
}

/**
 * "10 SUNNER NHẬN QUÀ MỚI NHẤT" (spec D.3).
 *
 * Always empty for now — prize grants are deferred alongside the Secret Box, so
 * there is no table to read. This returns `[]` rather than being left unwritten so
 * the sidebar has a real call site and renders its documented empty state
 * ("Chưa có dữ liệu", test case d662780b) from actual data rather than from a
 * hardcoded branch that would need unpicking later.
 *
 * When prizes land, only this function's body changes.
 */
export async function getRecentPrizeRecipients(): Promise<PrizeRecipient[]> {
  return [];
}
