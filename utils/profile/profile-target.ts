import "server-only";

import type { ProfileTarget } from "@/types/profile";
import { createClient } from "@/utils/supabase/server";
import { getViewerProfileId } from "@/utils/kudos/board-viewer";

/**
 * Which profile `/profile` is being asked for.
 *
 * One route, two faces: no `?id` means the caller's own page, `?id={uuid}` means
 * someone else's. The board already links here that way
 * (`app/kudos/use-board-interactions.ts` → `openProfile`).
 */

/**
 * Canonical UUID form, matched exactly rather than loosely.
 *
 * A loose check is not a style preference here. `?id=' or 1=1` reaching a
 * Postgres `uuid` column produces a `22P02` invalid-input error, and the honest
 * answer to a malformed id is 404 — not a 500 and not an error surfaced to the
 * reader. Rejecting the shape before the query means the database never sees it.
 */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * What `?id` turned out to be.
 *
 * Three cases, not two, and collapsing any pair of them is a bug: "absent" means the
 * self view, "invalid" means 404, and they are NOT the same answer. An earlier
 * version returned `null` for both and quietly showed you your own profile when you
 * followed a corrupted link.
 */
type IdParam =
  | { kind: "absent" }
  | { kind: "invalid" }
  | { kind: "id"; value: string };

/**
 * Read the raw `?id` from awaited search params.
 *
 * Next gives repeated query keys as an array (`?id=a&id=b`), so a caller cannot
 * assume a string. An array is REFUSED rather than having its first element picked:
 * two different ids in one request is not a profile page anyone asked for, and
 * silently choosing one hides the mistake.
 *
 * An empty or blank value is "absent" instead — `/profile?id=` is what a cleared
 * query string looks like, and showing your own page is the useful answer.
 */
function readIdParam(params: Record<string, string | string[] | undefined>): IdParam {
  const raw = params.id;

  if (raw === undefined) return { kind: "absent" };
  if (typeof raw !== "string") return { kind: "invalid" };

  const trimmed = raw.trim();
  return trimmed === "" ? { kind: "absent" } : { kind: "id", value: trimmed };
}

/**
 * Resolve the target profile, or `null` when the page should 404.
 *
 * `null` covers three genuinely different situations that all deserve the same
 * answer: a malformed `?id`, an `?id` naming a profile that does not exist, and no
 * session at all. The page maps `null` to `notFound()` — and for the signed-out
 * case that never fires in practice, because `proxy.ts` redirects to `/login`
 * before this runs. It is handled anyway so the function is total.
 *
 * ON PROBING. Any signed-in Sunner can already read the whole roster — the
 * recipient search in the compose modal is built on exactly that grant — so
 * distinguishing "no such profile" from "exists" through this route discloses
 * nothing new. That is why an unknown id gets a plain 404 rather than an
 * indistinguishable response.
 */
export async function getProfileTarget(
  params: Record<string, string | string[] | undefined>,
): Promise<ProfileTarget | null> {
  const viewerProfileId = await getViewerProfileId();
  if (!viewerProfileId) return null;

  const param = readIdParam(params);

  // No `?id` — the self view, with no database round trip to establish it.
  if (param.kind === "absent") {
    return { profileId: viewerProfileId, isSelf: true };
  }
  if (param.kind === "invalid") return null;

  const requestedId = param.value;
  if (!UUID_PATTERN.test(requestedId)) return null;

  // A self `?id` canonicalizes to the self view. Otherwise `/profile?id={me}`
  // would render a stranger's version of your own page — write bar instead of
  // your stats, no Sent option — which is the kind of bug that only ever shows up
  // when someone copies their own profile link.
  if (requestedId === viewerProfileId) {
    return { profileId: viewerProfileId, isSelf: true };
  }

  const supabase = await createClient();

  // Existence check only. `id` is the sole column selected — `email` and `user_id`
  // are withheld from the client grant, and asking for either fails the whole
  // query rather than just the column.
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", requestedId)
    .maybeSingle();

  if (error) {
    console.error("[profile] target lookup failed: %s", error.message);
    return null;
  }
  if (!data) return null;

  return { profileId: requestedId, isSelf: false };
}
