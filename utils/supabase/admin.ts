import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. **Bypasses RLS entirely.**
 *
 * Used for exactly one thing today: deleting the `auth.users` row Supabase
 * creates for a non-Sun* address before any of our code gets to inspect it.
 * The account exists for the duration of the code exchange; without this it
 * would linger forever, and repeated attempts would pile up junk accounts.
 *
 * `server-only` is not decoration here — this key can read and write every row
 * in the database. If it ever reaches a client bundle the whole RLS model is
 * moot, so the import poisons any attempt to pull this module into one.
 *
 * Returns `null` when the key is absent rather than throwing: the caller's job
 * (turning a bad login away) must still succeed on a deployment that has not
 * configured the secret. The orphan is a tidiness problem, not a security one —
 * the address has no roster row, so it cannot appear in the directory, be
 * mentioned, or send a Kudo.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secret) return null;

  return createSupabaseClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Best-effort removal of an account that should never have been created.
 *
 * Never throws: a failure here must not turn "you cannot sign in with that
 * address" into a 500. The outcome is logged for whoever cleans up later.
 */
export async function deleteAuthUser(userId: string): Promise<void> {
  const admin = createAdminClient();

  if (!admin) {
    console.warn(
      "[auth] SUPABASE_SECRET_KEY is not set; leaving rejected account %s in auth.users. " +
        "It has no roster profile, so it cannot appear in the Kudo directory.",
      userId,
    );
    return;
  }

  try {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      console.error("[auth] could not delete rejected account %s: %s", userId, error.message);
    }
  } catch (err) {
    console.error("[auth] deleting rejected account %s threw:", userId, err);
  }
}
