"use client";

import { useActionState } from "react";
import { signInWithEmail, type EmailSignInState } from "./actions";

/**
 * Dev-only email/password sign-in. Rendered only outside production so the
 * full session → redirect → logout loop is testable locally without Google.
 * The design UI stays Google-only.
 */
export function DevEmailSignIn() {
  const [state, action, pending] = useActionState<EmailSignInState, FormData>(
    signInWithEmail,
    undefined,
  );

  return (
    <details className="mt-8 max-w-xs text-left text-zinc-400">
      <summary className="cursor-pointer text-xs uppercase tracking-widest">
        Dev sign-in
      </summary>
      <form action={action} className="mt-3 flex flex-col gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="dev@example.com"
          className="rounded-md bg-zinc-800/80 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
        />
        <input
          name="password"
          type="password"
          required
          placeholder="password"
          className="rounded-md bg-zinc-800/80 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-zinc-200 px-3 py-2 text-sm font-medium text-zinc-900 disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in (dev)"}
        </button>
        {state?.error && (
          <p className="text-xs text-red-400">{state.error}</p>
        )}
      </form>
    </details>
  );
}
