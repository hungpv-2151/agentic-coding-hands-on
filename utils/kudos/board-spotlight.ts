import "server-only";

import {
  SPOTLIGHT_NODE_CAP,
  type BoardFilters,
  type SpotlightData,
  type SpotlightNode,
} from "@/types/kudos-board";
import { createClient } from "@/utils/supabase/server";

/**
 * Data behind the SPOTLIGHT BOARD word cloud (spec B.7).
 *
 * One name per RECIPIENT — the board celebrates who was thanked, so a Sunner who
 * received forty Kudos appears once and large, not forty times. The size weight is
 * their Kudos count; the click target and tooltip come from their most recent one.
 */

interface SpotlightRow {
  recipient_id: string;
  recipient_name: string;
  id: string;
  created_at: string;
}

/**
 * Nodes and the headline total.
 *
 * The aggregation happens here rather than in SQL because the shape wanted —
 * "newest Kudo per recipient, plus a count" — is a `distinct on` that PostgREST
 * cannot express, and adding a fourth view for it would be more schema than the
 * problem deserves. The row volume is bounded by the cap below.
 *
 * `totalKudos` is the count of EVERY Kudo matching the filters, not the number of
 * nodes. Spec B.7.1 calls for "388 KUDOS" — the campaign's scale — and collapsing
 * that to a distinct-recipient count would quietly under-report it.
 */
export async function getSpotlightData(filters: BoardFilters): Promise<SpotlightData> {
  const supabase = await createClient();

  let query = supabase
    .from("kudos_feed")
    .select("recipient_id, recipient_name, id, created_at", { count: "exact" });

  // Same filter semantics as the feed and carousel — selecting a hashtag narrows
  // the cloud too (spec B.1: "lọc cả phần Highlight Kudos và All Kudos").
  if (filters.hashtag) {
    query = query.contains("hashtag_labels", [filters.hashtag]);
  }
  if (filters.department) {
    query = query.eq("recipient_department", filters.department);
  }

  // Newest first, so the first row seen for each recipient IS their latest Kudo
  // and no per-recipient comparison is needed below.
  //
  // The row ceiling is deliberately generous relative to SPOTLIGHT_NODE_CAP: it
  // bounds memory, but a cap that clipped rows before grouping would silently drop
  // whole recipients rather than trimming the tail of an ordered list.
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .limit(SPOTLIGHT_NODE_CAP * 20)
    .returns<SpotlightRow[]>();

  if (error) {
    console.error("[kudos-board] spotlight query failed: %s", error.message);
    return { nodes: [], totalKudos: 0, truncated: false };
  }

  const byRecipient = new Map<string, SpotlightNode>();

  for (const row of data ?? []) {
    const existing = byRecipient.get(row.recipient_id);
    if (existing) {
      existing.kudosReceived += 1;
      continue;
    }
    byRecipient.set(row.recipient_id, {
      profileId: row.recipient_id,
      fullName: row.recipient_name,
      kudosReceived: 1,
      // Rows arrive newest-first, so this first sighting is the latest Kudo.
      latestKudoId: row.id,
      latestKudoAt: row.created_at,
    });
  }

  // Most-thanked first, so the cap trims the tail rather than an arbitrary slice —
  // the names that carry the cloud are the ones that survive.
  const ranked = [...byRecipient.values()].sort(
    (a, b) => b.kudosReceived - a.kudosReceived,
  );
  const truncated = ranked.length > SPOTLIGHT_NODE_CAP;
  const nodes = truncated ? ranked.slice(0, SPOTLIGHT_NODE_CAP) : ranked;

  if (truncated) {
    // Say it out loud. A silently truncated cloud reads as the complete picture,
    // and `truncated` is surfaced in the UI for the same reason.
    console.log(
      "[kudos-board] spotlight capped at %d nodes; %d recipients matched the filters.",
      SPOTLIGHT_NODE_CAP,
      ranked.length,
    );
  }

  return { nodes, totalKudos: count ?? nodes.length, truncated };
}
