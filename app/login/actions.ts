"use server";

import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/login-dictionary";

/**
 * Start the Google OAuth flow. Supabase returns a URL to Google's consent
 * screen; we redirect the browser there. Google returns to /auth/callback.
 */
export async function signInWithGoogle() {
  const supabase = await createClient();
  const origin =
    (await headers()).get("origin") ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=/todo` },
  });

  if (error || !data?.url) {
    redirect("/login?error=oauth");
  }

  redirect(data.url);
}

export type EmailSignInState = { error?: string } | undefined;

/**
 * Dev-only email/password sign-in so the session → redirect → logout loop is
 * testable locally without Google credentials. On first use it creates the
 * account (local Supabase has email confirmations disabled).
 */
export async function signInWithEmail(
  _prevState: EmailSignInState,
  formData: FormData,
): Promise<EmailSignInState> {
  // Server-side gate: this fallback must never be reachable in production,
  // regardless of what the client renders.
  if (process.env.NODE_ENV === "production") {
    return { error: "Email sign-in is disabled." };
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const supabase = await createClient();
  const signIn = await supabase.auth.signInWithPassword({ email, password });
  if (!signIn.error && signIn.data.session) {
    redirect("/todo");
  }

  // First-time dev login: create the account (local Supabase issues a session
  // immediately since email confirmations are disabled).
  const signUp = await supabase.auth.signUp({ email, password });
  if (signUp.error) {
    return { error: signUp.error.message };
  }
  if (!signUp.data.session) {
    // No session back → the account already exists and the password was wrong.
    return { error: "Invalid credentials, or account requires confirmation." };
  }

  redirect("/todo");
}

/** Persist the UI locale in the NEXT_LOCALE cookie. */
export async function setLocale(locale: Locale) {
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
