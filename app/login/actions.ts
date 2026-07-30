"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { SUNNER_EMAIL_DOMAIN } from "@/utils/auth/sunner-domain";

/**
 * Start the Google OAuth flow. Supabase returns a URL to Google's consent
 * screen; we redirect the browser there. Google returns to /auth/callback.
 *
 * `hd` asks Google to offer only Sun* accounts in the picker, which spares
 * someone the round trip of choosing a personal address and being turned away.
 * It is a COURTESY, not the guard — `hd` is a hint Google honours in its own
 * UI and nothing stops a crafted request from arriving without it. The real
 * enforcement is the email check in /auth/callback, backed by the
 * `profiles_email_is_sunner` constraint in the database.
 */
export async function signInWithGoogle() {
  const supabase = await createClient();
  const origin =
    (await headers()).get("origin") ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=/`,
      queryParams: {
        hd: SUNNER_EMAIL_DOMAIN,
        // Without this, Google silently reuses the last session and someone
        // signed in with a personal account never gets the chance to pick
        // their Sun* one — they just bounce off the domain check every time.
        prompt: "select_account",
      },
    },
  });

  if (error || !data?.url) {
    redirect("/login?error=oauth");
  }

  redirect(data.url);
}
