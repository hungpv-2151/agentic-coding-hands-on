import "server-only";

import { createClient } from "@/utils/supabase/server";
import type { KudoRecipient } from "@/types/kudos";

/**
 * Sunner directory queries backing the recipient field and @-mention list.
 *
 * Server-only: `public.profiles` is readable by `authenticated` alone, so these
 * run against the caller's session. A signed-out caller gets an empty list
 * rather than an error — the directory simply does not exist for them.
 */

/** Never return the whole company for a one-character query. */
const RESULT_LIMIT = 10;

/** Columns chosen deliberately: no email, no user_id, nothing the UI does not render. */
const PROFILE_COLUMNS = "id, full_name, avatar_url, department";

interface ProfileRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  department: string | null;
}

/**
 * Sunners matching `term`, excluding the caller.
 *
 * The caller is excluded because a Kudo to yourself is rejected by the
 * `kudos_no_self` check constraint — offering yourself as an option would only
 * lead to a failure at submit.
 *
 * `term` is trimmed before matching (test case ID-10) and an empty term returns
 * nothing rather than everything.
 */
export async function searchRecipients(term: string): Promise<KudoRecipient[]> {
  return searchDirectory(term, { excludeSelf: true });
}

/**
 * Sunners matching `term` for the @-mention list.
 *
 * Unlike recipients, the caller is NOT excluded: mentioning yourself inside the
 * body is harmless, and filtering it would be a surprise rather than a guard.
 */
export async function searchMentionables(term: string): Promise<KudoRecipient[]> {
  return searchDirectory(term, { excludeSelf: false });
}

async function searchDirectory(
  term: string,
  { excludeSelf }: { excludeSelf: boolean },
): Promise<KudoRecipient[]> {
  const needle = term.trim();
  if (needle.length === 0) return [];

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  // `profiles.id` is NOT the auth user id — a roster row exists before its
  // owner ever signs in, so it owns its own id and gains `user_id` on first
  // login. Excluding `user.id` here would therefore exclude nobody, and the
  // caller would find themselves in their own recipient list.
  const { data: selfProfileId } = await supabase.rpc("current_profile_id");

  let query = supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    // `%` and `_` are wildcards in LIKE. Escaping them keeps a search for
    // "100%" from matching every Sunner in the company.
    .ilike("full_name", `%${escapeLikePattern(needle)}%`)
    .order("full_name")
    .limit(RESULT_LIMIT);

  if (excludeSelf && selfProfileId) {
    query = query.neq("id", selfProfileId);
  }

  const { data, error } = await query;

  if (error) {
    // Log server-side; the caller gets an empty list, never a database message.
    console.error("[kudos] directory search failed:", error.message);
    return [];
  }

  return (data ?? []).map(toRecipient);
}

function toRecipient(row: ProfileRow): KudoRecipient {
  return {
    id: row.id,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    department: row.department,
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}
