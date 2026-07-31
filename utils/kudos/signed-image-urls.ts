import "server-only";

import { KUDO_IMAGE_BUCKET } from "@/types/kudos";
import { createAdminClient } from "@/utils/supabase/admin";

/**
 * Kudo attachments, resolved to signed URLs.
 *
 * This module does TWO things that look separable and are not: it reads the
 * storage paths out of `public.kudo_images`, and it signs them. Splitting them
 * would mean the paths travelling somewhere — a prop, an RSC payload, a client
 * component — and the paths are exactly what must not travel.
 *
 * WHY. `public.kudo_images` is author-only by RLS, and the storage migration that
 * created the bucket says so in as many words: the read path "must serve
 * attachments as signed URLs minted server-side with the service role, NOT by
 * loosening this policy." The reason is that `storage.objects.owner` holds the
 * uploader's uid, so a readable path is a readable sender — and an anonymous
 * Kudo would be unmasked by walking kudo → path → owner. Keeping paths inside
 * this module means there is no such walk available to anyone.
 *
 * The service-role client bypasses RLS entirely, which is what lets it read
 * another Sunner's `kudo_images` rows. That is the intended use, and `server-only`
 * above is what stops this file from ever reaching a browser bundle.
 */

/**
 * How long a signed URL stays valid.
 *
 * One hour, comfortably longer than a page render but short enough that a URL
 * copied out of devtools stops working the same afternoon. The board route is
 * `force-dynamic` (phase 09), so URLs are minted fresh on every request and this
 * TTL never has to outlive a cache entry — if that route is ever made static,
 * this number becomes a bug rather than a setting.
 */
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Attachment URLs for one Kudo, in the order the sender arranged them. */
export type KudoImageUrlMap = Map<string, string[]>;

/**
 * Resolve attachments for a batch of Kudos.
 *
 * Batched deliberately: a ten-card feed page where each card holds five images is
 * one query and one signing call, not fifty of each.
 *
 * Degrades rather than throws. When `SUPABASE_SECRET_KEY` is absent
 * `createAdminClient()` returns null — the documented behaviour of that module —
 * and a board with no attachment thumbnails is a far better outcome than a page
 * that will not render. The same holds for a storage error: attachments are
 * decoration around the words, which are the point.
 */
export async function signKudoImageUrls(kudoIds: string[]): Promise<KudoImageUrlMap> {
  const empty: KudoImageUrlMap = new Map();
  if (kudoIds.length === 0) return empty;

  const admin = createAdminClient();

  if (!admin) {
    console.warn(
      "[kudos-board] SUPABASE_SECRET_KEY is not set; rendering %d Kudos without attachments.",
      kudoIds.length,
    );
    return empty;
  }

  // `position` orders the gallery — the sender arranged these and the card must
  // honour that order rather than whatever the planner returns.
  const { data: rows, error } = await admin
    .from("kudo_images")
    .select("kudo_id, storage_path, position")
    .in("kudo_id", kudoIds)
    .order("position", { ascending: true });

  if (error) {
    console.error("[kudos-board] could not read kudo_images: %s", error.message);
    return empty;
  }
  if (!rows || rows.length === 0) return empty;

  const paths = rows.map((row) => row.storage_path);

  const { data: signed, error: signError } = await admin.storage
    .from(KUDO_IMAGE_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

  if (signError) {
    console.error("[kudos-board] could not sign kudo images: %s", signError.message);
    return empty;
  }

  // `createSignedUrls` returns results positionally and reports per-object
  // failures inline via `error`, so a single missing object degrades that one
  // thumbnail instead of the whole page. Index by path to reattach them.
  const urlByPath = new Map<string, string>();
  signed?.forEach((entry, index) => {
    const path = paths[index];
    if (entry.signedUrl && !entry.error) {
      urlByPath.set(path, entry.signedUrl);
    } else if (entry.error) {
      console.error("[kudos-board] could not sign %s: %s", path, entry.error);
    }
  });

  const result: KudoImageUrlMap = new Map();
  for (const row of rows) {
    const url = urlByPath.get(row.storage_path);
    if (!url) continue;

    const existing = result.get(row.kudo_id);
    if (existing) existing.push(url);
    else result.set(row.kudo_id, [url]);
  }

  return result;
}
