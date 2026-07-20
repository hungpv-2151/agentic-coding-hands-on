"use client";

import { useTransition } from "react";
import { GoogleLoginButton } from "./components/google-login-button";
import { signInWithGoogle } from "./actions";

/**
 * Wires the presentational GoogleLoginButton to the Supabase OAuth action,
 * driving the button's disabled + spinner state via a transition while the
 * browser is redirected to Google.
 */
export function GoogleSignIn({ label, error }: { label: string; error?: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <GoogleLoginButton
      label={label}
      pending={pending}
      error={error}
      onSignIn={() => startTransition(() => signInWithGoogle())}
    />
  );
}
