# System Architecture

**Stack:** Next.js 16.2.10 (App Router) · React 19.2.4 · Tailwind CSS v4 · Supabase (`@supabase/ssr` + `@supabase/supabase-js`)

This doc focuses on the auth flow shipped on `feat/login-page-supabase`. For the feature-level
write-up (routes, env setup, local run steps) see `docs/features/login.md`.

## Next.js 16 note: `proxy.ts`, not `middleware.ts`

Next 16 renamed the root middleware file to `proxy.ts` (default export `proxy(req)`, runs on the
Node.js runtime by default — no `runtime` export needed, and Next 16 throws if one is set). This
repo's root `proxy.ts` is the session-refresh + route-guard layer for every request except static
assets and `/auth/callback`.

## Components

| Layer | File | Responsibility |
|---|---|---|
| Route guard | `proxy.ts` | Refreshes the Supabase session cookie on every navigation; redirects unauthenticated users off `/todo`, authenticated users off `/login`. |
| Browser client | `utils/supabase/client.ts` | `createBrowserClient` for Client Components. |
| Server client | `utils/supabase/server.ts` | `createServerClient` for Server Components / Server Actions / Route Handlers, backed by `await cookies()` (Next 16 async API). |
| OAuth callback | `app/auth/callback/route.ts` | Exchanges Google's `code` for a session via `exchangeCodeForSession`, then redirects to `next` (validated, defaults to `/todo`). |
| Server actions | `app/login/actions.ts` | `signInWithGoogle` (starts OAuth), `signInWithEmail` (dev-only fallback), `setLocale` (writes `NEXT_LOCALE` cookie). |
| Protected page | `app/todo/page.tsx` + `app/todo/actions.ts` | Re-checks `auth.getUser()` server-side (defense in depth beyond `proxy.ts`) and exposes `logout`. |
| i18n | `lib/i18n/login-dictionary.ts` | VN/EN string dictionary keyed by the `NEXT_LOCALE` cookie; `getLocale()` / `getLoginMessages()`. |

## Session model

Sessions are cookie-based (Supabase's `@supabase/ssr` cookie adapter), not localStorage tokens.
`proxy.ts` and `utils/supabase/server.ts` both wire `getAll`/`setAll` against the request/response
(or `next/headers` `cookies()`) cookie jars so a refreshed access token set during `getUser()` is
carried forward correctly:

- In `proxy.ts`, `setAll` writes to both the incoming `request` (so downstream Server Components
  see the refreshed cookies in the same request) and a freshly-built `NextResponse`.
- In `utils/supabase/server.ts`, `setAll` is wrapped in try/catch — Server Components can't write
  cookies (Next.js restriction), so the write is a no-op there; `proxy.ts` is what actually
  persists the refresh to the browser.

## Auth flow (login → callback → session → /todo)

```
Browser              proxy.ts                  Server Action /            Supabase Auth      /auth/callback
  |                (every request)             app/login/actions.ts                          (Route Handler)
  |                     |                            |                        |                    |
  |-- GET /login ------>|                            |                        |                    |
  |   (no session)      |-- getUser() [no cookie] -->|                        |                    |
  |<-- render /login ---|                            |                        |                    |
  |                                                   |                        |                    |
  |-- click "Login With Google" -------------------->|                        |                    |
  |                                    signInWithGoogle()                     |                    |
  |                                                   |-- signInWithOAuth --->|                    |
  |                                                   |<-- { url } -----------|                    |
  |<---------------------------- redirect(url) ------|                        |                    |
  |                                                                            |                    |
  |-- browser -> Google consent -> Google redirects to redirectTo ----------->|                    |
  |                                                                            |-- 302 w/ ?code --->|
  |                                                                            |                    |
  |                                                                    exchangeCodeForSession(code) |
  |                                                                            |<-------------------|
  |<----------------------------- redirect(next, default /todo) --------------------------------- -|
  |                                                                                                 |
  |-- GET /todo -------->|                                                                          |
  |   (session cookie)   |-- getUser() [valid] --> user                                             |
  |<-- render /todo ------ (also re-checked in app/todo/page.tsx as defense in depth) --------------|
```

Mermaid version (for renderers that support it):

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as proxy.ts
    participant A as login/actions.ts
    participant S as Supabase Auth
    participant C as /auth/callback

    B->>P: GET /login (no session)
    P->>P: getUser() -> null
    P-->>B: render /login

    B->>A: signInWithGoogle()
    A->>S: signInWithOAuth({ provider: google, redirectTo })
    S-->>A: { url }
    A-->>B: redirect(url)

    B->>S: consent screen
    S->>C: redirect with ?code
    C->>S: exchangeCodeForSession(code)
    S-->>C: session cookies
    C-->>B: redirect to next (default /todo)

    B->>P: GET /todo (session cookie)
    P->>P: getUser() -> user
    P-->>B: render /todo (re-checked again in page.tsx)
```

## Route guard details (`proxy.ts`)

- `PROTECTED_ROUTES = ["/todo"]`, `AUTH_ROUTES = ["/login"]`, matched with a segment-safe helper
  (`pathname === r || pathname.startsWith(r + "/")`) so a future sibling route (e.g. `/todos`)
  isn't misclassified.
- No session + protected route → redirect to `/login`.
- Session present + auth route → redirect to `/todo`.
- `matcher` excludes `_next/static`, `_next/image`, `favicon.ico`, static asset extensions, and
  `/auth/callback` (the callback sets cookies and redirects on its own; running the guard on it
  would be redundant).
- If `supabase.auth.getUser()` throws (e.g. Supabase unreachable), the catch treats the user as
  unauthenticated — this **fails closed** for protected routes (they redirect to `/login`) while
  public routes still render. The error is logged via `console.error`.
- Cookies picked up during the token refresh are relayed onto redirect responses too
  (`redirectPreservingCookies`), so a refresh that happens right before a redirect isn't lost.

## OAuth callback hardening (`app/auth/callback/route.ts`)

- The `next` query param (post-login destination) is validated before use: it must start with a
  single `/` and must not match `/[/\\]` (i.e. no `//evil.com` or `/\evil.com`), otherwise it falls
  back to `/todo`. This closes an open-redirect path (CWE-601) — a raw `${origin}${next}` string
  build is exploitable via authority-confusion payloads (e.g. `next="@evil.com"`) if left
  unvalidated.
- `?error=` from Supabase (user cancelled, provider error) redirects to `/login?error=oauth`.

## Server Action security note

Server Actions are directly invokable regardless of what the UI conditionally renders — a Proxy
matcher excluding a path does **not** exclude Server Function calls. `signInWithEmail` (the dev
email/password fallback) therefore gates itself server-side (`NODE_ENV === "production"` returns
an error immediately), rather than relying solely on `app/login/page.tsx` hiding the form outside
production. Always verify auth/authorization inside the action itself, not just at the UI or proxy
layer.

## i18n (VN/EN)

- No i18n framework — a small dictionary (`lib/i18n/login-dictionary.ts`) keyed by `Locale = "vi" | "en"`.
- Active locale is read from the `NEXT_LOCALE` cookie server-side (`getLocale()`), defaulting to
  `"vi"` if absent or unrecognized.
- `setLocale` (a Server Action in `app/login/actions.ts`) writes the cookie
  (`path: "/", maxAge: 1 year, sameSite: "lax"`); the client-side `LocaleSwitcher` calls it inside
  a transition and then `router.refresh()` so server-rendered strings pick up the change.
- Scope is intentionally limited to the login screen's own strings — this is not a full app-wide
  i18n solution.

## Related docs

- `docs/features/login.md` — routes, env vars, local setup, Google-only vs dev-fallback design.
- `docs/project-changelog.md` — dated changelog entries for this feature.
