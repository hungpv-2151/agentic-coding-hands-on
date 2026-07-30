import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { deleteAuthUser } from "@/utils/supabase/admin";
import {
  AUTH_ERROR_DOMAIN,
  AUTH_ERROR_PARAM,
  isSunnerEmail,
} from "@/utils/auth/sunner-domain";

/**
 * OAuth callback. Google (via Supabase) redirects here with a `code` that we
 * exchange for a session, then forward the user to their destination.
 *
 * This is also where the Sun*-only rule is actually enforced. The `hd` hint on
 * the way out is a Google-side convenience; by the time we get here the account
 * ALREADY EXISTS in `auth.users` — Supabase creates it as part of the exchange,
 * before any of our code runs. So a non-Sunner cannot be prevented from
 * arriving; they can only be turned around immediately, which is what happens
 * below: session dropped, account deleted, sent home with a toast.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Only allow same-origin relative paths — reject open-redirect payloads
  // like "//evil.com" or "/\\evil.com" (CWE-601).
  const nextParam = searchParams.get("next") ?? "/";
  const next =
    nextParam.startsWith("/") && !/^\/[/\\]/.test(nextParam)
      ? nextParam
      : "/";

  if (searchParams.get("error")) {
    return NextResponse.redirect(`${origin}/login?error=oauth`);
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.user) {
      if (!isSunnerEmail(data.user.email)) {
        // Drop the session first, so the browser leaves here signed out and the
        // header's profile icon shows its unauthenticated state.
        await supabase.auth.signOut();
        // Then remove the account the exchange just created. Best-effort: it
        // has no roster profile either way, so it can never reach the Kudo
        // directory — this only stops junk accumulating in auth.users.
        await deleteAuthUser(data.user.id);

        return NextResponse.redirect(
          `${origin}/?${AUTH_ERROR_PARAM}=${AUTH_ERROR_DOMAIN}`,
        );
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth`);
}
