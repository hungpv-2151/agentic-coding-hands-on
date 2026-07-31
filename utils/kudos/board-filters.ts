import "server-only";

import type { BoardFilterOptions, BoardFilters, FilterOption } from "@/types/kudos-board";
import { createClient } from "@/utils/supabase/server";

/**
 * Options for the two filter dropdowns (specs B.1.1 and B.1.2).
 *
 * Both lists come from CATALOGS, not from what happens to be in use. A department
 * with nobody assigned and a hashtag nobody has used yet both still belong in their
 * dropdown — the design enumerates them, and a list that shrinks as data changes
 * would make the filter feel broken.
 */

/** Read both catalogs in parallel — neither depends on the other. */
export async function getBoardFilterOptions(): Promise<BoardFilterOptions> {
  const supabase = await createClient();

  const [departments, hashtags] = await Promise.all([
    supabase
      .from("departments")
      .select("code, name")
      // Catalog order, taken from the design's own grouping rather than
      // alphabetical — see the departments migration.
      .order("sort_order", { ascending: true }),
    supabase
      .from("hashtags")
      .select("label, is_official")
      // Official tags first, then alphabetical within each group. The 13 curated
      // tags are what the design shows; anything a Sunner invented sorts below
      // them rather than jumbling through the list.
      .order("is_official", { ascending: false })
      .order("label", { ascending: true }),
  ]);

  if (departments.error) {
    console.error("[kudos-board] department options failed: %s", departments.error.message);
  }
  if (hashtags.error) {
    console.error("[kudos-board] hashtag options failed: %s", hashtags.error.message);
  }

  return {
    departments: (departments.data ?? []).map(
      (row): FilterOption => ({ value: row.code as string, label: row.name as string }),
    ),
    // The filter matches on label (the view exposes `hashtag_labels` as text), so
    // value and label are the same string here. Keeping both fields means the
    // dropdown component does not need to know that.
    hashtags: (hashtags.data ?? []).map(
      (row): FilterOption => ({ value: row.label as string, label: row.label as string }),
    ),
  };
}

/**
 * Read the filter state out of URL search params.
 *
 * Filters live in the URL rather than in component state for two reasons: the
 * Server Component re-fetches when they change (so "top 5 by hearts" is always
 * computed by the database rather than re-sorted client-side over a stale page),
 * and a filtered board becomes a shareable link.
 *
 * Unknown values are passed through rather than validated against the catalogs. A
 * bogus hashtag simply matches no Kudos and the board shows its empty state, which
 * is the right answer for a hand-edited URL — and validating here would mean two
 * extra catalog queries before the page could render.
 */
export function readBoardFilters(params: {
  hashtag?: string | string[];
  department?: string | string[];
}): BoardFilters {
  return {
    hashtag: firstValue(params.hashtag),
    department: firstValue(params.department),
  };
}

function firstValue(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}
