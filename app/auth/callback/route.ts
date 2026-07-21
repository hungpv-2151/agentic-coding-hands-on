import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

/**
 * OAuth callback. Google (via Supabase) redirects here with a `code` that we
 * exchange for a session, then forward the user to their destination.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Only allow same-origin relative paths — reject open-redirect payloads
  // like "//evil.com" or "/\\evil.com" (CWE-601).
  const nextParam = searchParams.get("next") ?? "/todo";
  const next =
    nextParam.startsWith("/") && !/^\/[/\\]/.test(nextParam)
      ? nextParam
      : "/todo";

  if (searchParams.get("error")) {
    return NextResponse.redirect(`${origin}/login?error=oauth`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth`);
}
