# Adversarial Review — SAA 2025 Login (feat/login-page-supabase)

Scope: proxy.ts, utils/supabase/{client,server}.ts, app/auth/callback/route.ts,
app/login/*, app/todo/*, lib/i18n/login-dictionary.ts, supabase/config.toml, .env.example.

Verified: `tsc --noEmit` clean, `eslint` clean, all files < 200 lines. Confirmed against
`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` (Next 16
Proxy conventions) and by exercising the redirect-URL construction in Node directly.

## Critical

**[CRITICAL] app/auth/callback/route.ts:11,21 — open redirect via unvalidated `next` param (CWE-601)**
`next = searchParams.get("next") ?? "/todo"` is concatenated raw: `` `${origin}${next}` ``.
Verified in Node that `next="@evil.com"` produces `http://localhost:3000@evil.com/`, which
`new URL()` parses as **host `evil.com`** (userinfo/authority confusion) — the browser is sent
to `evil.com`, not the app. (`//evil.com` and `\\evil.com` are *not* exploitable this way — they
stay same-origin — but `@evil.com` is.) Exploitability is gated on the attacker also supplying a
valid `code`, which normally only the legitimate user's browser has after Google consent, but the
callback route is public (excluded from proxy) and does zero validation of `next`, so this is a
real CWE-601 finding, not a theoretical one — don't rely on the code requirement as the only gate.
**Fix:** reject anything that isn't a single-leading-slash relative path: `next.startsWith("/") && !next.startsWith("//") && !next.includes("@")`, else fall back to `/todo`. Same validation belongs in `app/login/actions.ts` if `next` is ever made caller-configurable there.

**[CRITICAL] app/login/actions.ts:36-62 — dev-only email/password sign-in has no server-side production gate**
`signInWithEmail` is only hidden by the *caller*: `app/login/page.tsx:53` does
`{process.env.NODE_ENV !== "production" && <DevEmailSignIn />}`. The server action itself
(`app/login/actions.ts`) has no `NODE_ENV` check — it is a real, directly-invokable Server
Function regardless of what the UI renders (Next's own docs warn about exactly this: "a Proxy
matcher that excludes a path will also skip Server Function calls... always verify
authentication/authorization inside each Server Function rather than relying on [UI/proxy] alone").
Combined with `supabase/config.toml` now flipping `enable_signup` false→true and
`skip_nonce_check` false→true for this branch, an attacker who finds/guesses the action reference
in production could self-register and sign in without Google, entirely bypassing the intended
Google-only design.
**Fix:** guard inside the action itself:
```ts
export async function signInWithEmail(...) {
  if (process.env.NODE_ENV === "production") {
    return { error: "Not available." };
  }
  ...
}
```
Never rely solely on conditional rendering to gate a mutating server action.

## High

**[HIGH] app/login/actions.ts:47-59 — login/signup conflation is both a correctness bug and an abuse vector**
Any `signInWithPassword` failure — wrong password on an *existing* account, rate limiting, a
disabled account, whatever — falls through to `supabase.auth.signUp({ email, password })`. Only
`signUp.error` gates the final `redirect("/todo")`. Supabase intentionally returns
success-without-session from `signUp` for an already-registered, confirmed email (anti-enumeration
behavior), so this code will happily call `redirect("/todo")` for a wrong-password attempt against
someone else's account — no session is actually created (the `/todo` re-check catches it and bounces
back to `/login`, so it's not an auth bypass), but: (a) it turns every failed login into a signup
API call, which if email confirmations are ever enabled for this environment spams the real
account owner's inbox on every guessed wrong password against their email, and (b) differing
`signUp.error` messages between "brand-new email" and "existing email, wrong password" is a
user-enumeration oracle.
**Fix:** don't auto-signup on login failure. Either split into explicit sign-in/sign-up forms, or
inspect the sign-in error type (e.g. only attempt signUp when the account genuinely doesn't exist —
Supabase doesn't give you that cleanly, so the safe move is to not conflate these flows at all).

**[HIGH] supabase/config.toml:150,198,310 — `enable_signup: true` and `skip_nonce_check: true` need an explicit "local-only" confirmation**
`git diff` shows: `additional_redirect_urls` gained `/auth/callback` (fine), `auth.email.enable_signup`
flipped false→true, and `auth.external.google` (or oidc) `skip_nonce_check` flipped false→true.
These are reasonable *local dev* conveniences but `config.toml` is also the file used by
`supabase db push`/linked-project config sync — if this repo's Supabase project is ever linked to
a hosted/production project and someone runs a config-sync command, these two flags would relax
production auth posture (open self-registration + skipped OIDC nonce verification, which weakens
replay protection on the Google OIDC flow). Not a code bug, but pair this with #2/#3 above — it's
the same backdoor path from a different angle.
**Fix:** confirm (and ideally comment in-file) that this config only ever applies to the local CLI
stack; verify no deploy pipeline runs `supabase config push`/`db push --linked` against a
production project using this file's auth section.

## Medium

**[MEDIUM] app/login/actions.ts:14-15 — `redirectTo` origin trusts the reflected `Origin` request header**
`(await headers()).get("origin") ?? "http://localhost:3000"`. In practice Next's own CSRF-origin
check on Server Actions makes a mismatched Origin unlikely to reach this code path, and the
fallback is dev-friendly, but: reflecting a request header to build the OAuth `redirectTo` is
fragile behind reverse proxies/CDNs that don't forward `Origin` on POST, and a silent fallback to
`localhost:3000` in a misconfigured prod deploy breaks login with no diagnostic. Prefer a trusted
env var (e.g. `NEXT_PUBLIC_SITE_URL`) as the canonical origin, falling back to the header only if
you must support preview-deployment URLs.

**[MEDIUM] proxy.ts:47-48 — route matching is prefix-based, not exact**
`PROTECTED_ROUTES.some(p => pathname.startsWith(p))` / same for `AUTH_ROUTES`. Today only
`/todo` and `/login` exist so it's harmless, but the first sibling route added later
(`/todoist`, `/login-help`, `/loginx`, etc.) will silently inherit protected/auth-route
treatment. Cheap to future-proof now: `pathname === p || pathname.startsWith(p + "/")`.

## Low

**[LOW] proxy.ts:34-36 — comment says "fail open," behavior is actually fail-closed (which is correct)**
The comment claims failing `getUser()` calls "fail open to an unauthenticated state." Verified
behavior: `user` stays `null` on error, so protected routes (`/todo`) still redirect to `/login` —
that's fail-*closed* for access control, which is the safe/correct choice. The comment is just
misleading about which direction "open" refers to (open for public routes, closed for protected
ones) — worth a one-line comment fix so a future reader doesn't "fix" it into an actual hole.

**[LOW] proxy.ts:42-44 — `getUser()` errors are swallowed with no logging**
`catch { user = null; }` has no `console.error`/telemetry. A genuine misconfiguration (bad
`NEXT_PUBLIC_SUPABASE_URL`, network outage) will silently log every user out with zero signal in
logs. Add at least a `console.error(err)` in the catch for observability.

## Verified correct (things explicitly scrutinized, no bug found)

- **proxy.ts cookie relay pattern (lines 13-32)** matches the official `@supabase/ssr` proxy
  recipe exactly (getAll/setAll, `NextResponse.next({ request })` rebuild, then mirror onto the
  response) — this is the correct pattern; a naive port of this often drops the second
  `cookiesToSet.forEach` and silently logs users out. Confirmed present.
- **`redirectPreservingCookies` (lines 63-73)**: `response.cookies.set(cookie)` single-object form
  is a valid overload (`node_modules/next/dist/compiled/@edge-runtime/cookies/index.d.ts:187`,
  `set(...args: [...] | [options: ResponseCookie])`) — cookies set during the `getUser()` refresh
  are correctly carried onto the redirect response, so a token refresh right before a redirect
  won't silently drop the new session cookie.
- **proxy.ts matcher (line 79)**: correctly excludes `_next/static`, `_next/image`, `favicon.ico`,
  static asset extensions, and `/auth/callback`. `runtime` is correctly *not* set (Next 16 would
  throw if it were — proxy defaults to Node.js runtime).
- **Defense in depth is real**, not decorative: `app/todo/page.tsx:8-15` performs its own
  `supabase.auth.getUser()` and redirects independently of proxy. Confirmed this actually catches
  the login/signup-conflation bug above (issue #3) from becoming an auth bypass.
- **`cookies()`/`headers()`/`searchParams` are all correctly awaited** everywhere (Next 16 async
  APIs) — `utils/supabase/server.ts:9`, `login-dictionary.ts:36`, `actions.ts:15,66`,
  `login/page.tsx:20`.
- **Route Handler vs Server Component cookie-write distinction** is handled correctly:
  `utils/supabase/server.ts:20-27` wraps `cookieStore.set` in try/catch for the read-only Server
  Component case (with an accurate comment); the OAuth callback (a Route Handler) and the login
  Server Actions can and do write cookies without that restriction.
- **No secrets committed**: `.env.example` contains only placeholders; `SUPABASE_SECRET_KEY` is
  declared but never imported/used anywhere in `app/`, `utils/`, `lib/`, or `proxy.ts` (grepped) —
  no accidental service-role key usage in a client/edge-reachable path.
- **File size / KISS**: every changed file is well under the 200-line cap (largest is
  `proxy.ts` at 81 lines); component split (page → hero/header/footer → presentational
  button/selector) is clean separation, no duplicated logic found.
- **`useActionState`/`useTransition` usage** (`dev-email-signin.tsx`, `google-signin.tsx`,
  `locale-switcher.tsx`) matches idiomatic React 19 Server Action wiring — pending states,
  transitions, and the presentational/container split are all correct.

## Unresolved questions
- Is `supabase/config.toml` ever synced to a hosted/production Supabase project (via `supabase db push` / `config push`) from this repo, or is it strictly local-only? This determines whether finding #3 (Medium) should actually be Critical.
- Is the `next` param in `/auth/callback` ever intended to be attacker/partner-supplied (e.g. deep links), or should it just be dropped in favor of a hardcoded `/todo`? If the latter, the simplest fix for the Critical open-redirect finding is to delete the param entirely rather than validate it.

**Status:** DONE_WITH_CONCERNS
**Summary:** Two Critical findings (open redirect via `next` param on the OAuth callback; dev email/password server action reachable in production with no server-side gate), one High logic bug (login failure silently falls back to signup), one High config-scope question (local vs prod Supabase config), plus Medium/Low hardening items. Core Supabase SSR cookie-relay pattern in proxy.ts and the server/client boundary are implemented correctly — no auth-bypass currently reachable end-to-end because `/todo`'s own re-check catches the logic bug, but the two Critical items are directly exploitable/reachable as written.
