# Adversarial Review — Prelaunch Gate + Countdown

Scope: `proxy.ts`, `lib/launch.ts`, `app/prelaunch/page.tsx`, `app/prelaunch/countdown.tsx`, `lib/i18n/prelaunch-dictionary.ts`. Cross-checked against `utils/supabase/server.ts`, `app/todo/page.tsx`, `app/login/page.tsx`, `app/auth/callback/route.ts`, and `plans/260721-1106-prelaunch-countdown-page/clarifications.md`.

## Overall Assessment
The gate matrix is correct and fails closed. No bypass found for any of the four states (signed-out / before / unset / after). `getUser()` (not `getSession()`) is used consistently for trust, cookies are preserved across redirects per the documented Supabase SSR pattern, and the launch-instant boundary is consistent between `proxy.ts`'s `getLaunchStatus` (`now < at` → before) and `countdown.tsx`'s clamp (`remaining <= 0` → zero + redirect) — no off-by-one. Findings below are Medium/Low robustness and UX-correctness issues, not gate bypasses.

## Critical Issues
None found.

## High Priority
None found.

## Medium Priority

**M1 — SSR/client hydration mismatch risk in countdown digits**
`app/prelaunch/countdown.tsx:112-114`
```
const [parts, setParts] = useState<TimeParts>(() =>
  toTimeParts(launchAtMs - Date.now()),
);
```
`PrelaunchPage` is a dynamic route (it calls `cookies()` transitively via `supabase.auth.getUser()`), so it is server-rendered per request, and `Countdown` — despite being `"use client"` — is still SSR'd for the initial HTML. The `useState` initializer runs once server-side (using server wall-clock `Date.now()`) and once again client-side at hydration (using the browser's clock, after network latency). If the two `Date.now()` calls straddle a minute boundary, the server-rendered digit strings and the client-hydrated digit strings differ, producing a React hydration mismatch (console error, and React discarding/re-rendering that subtree). Low probability per request (only right at a minute boundary) but will happen in production at some rate.
Fix: don't seed digits from `Date.now()` in the initializer for the first paint. Render a static/placeholder first frame (or `"00"`s) via `useState<TimeParts | null>(null)` and compute real values only in the `useEffect` (post-hydration), or mark the digits `suppressHydrationWarning`.

**M2 — Client clock skew causes a redirect bounce at the boundary**
`app/prelaunch/countdown.tsx:117-130` vs `lib/launch.ts:31-35` / `proxy.ts:61-77`
The auto-redirect to `/todo` is driven entirely by the browser's `Date.now()`. If the visitor's system clock runs fast relative to the server, `router.replace("/todo")` fires before the server's `getLaunchStatus()` flips to `"after"`. The subsequent navigation to `/todo` hits `proxy.ts`, which (correctly, per the gate) redirects back to `/prelaunch` — not a bypass, not an infinite loop (it's one client-triggered push, not a repeating effect), but it does produce a jarring bounce/flash back to the countdown right as it hit zero. Conversely a slow client clock means the countdown will keep ticking (showing time remaining) for a while after the event is actually already live and reachable by direct navigation.
Fix (optional, low priority): treat the client timer as advisory only; on tick, instead of trusting `Date.now()` alone, don't hard-clamp the UI — or accept this as intended best-effort behavior and document it. Not worth a network time-sync round trip for a countdown UI, but worth an explicit comment acknowledging the tradeoff.

**M3 — No format enforcement on `NEXT_PUBLIC_LAUNCH_AT`'s timezone offset**
`lib/launch.ts:18-23`
The header comment says the var should be "an absolute ISO-8601 instant, e.g. `2026-07-25T09:00:00+07:00`" but `getLaunchAt()` accepts anything `new Date(raw)` can parse without validating an offset/`Z` is present. A value like `2026-07-25T09:00:00` (no offset) is parsed by the JS engine as **local time of the server process**, not a guaranteed instant — if the deploy container's TZ differs from what whoever set the env var assumed, the computed instant silently shifts by hours instead of failing to `"unset"` (which would at least be visible/safe). Since this single value drives both the server gate and the client countdown (via server-computed epoch ms), a bad-but-parseable value degrades silently rather than failing closed.
Fix: reject (treat as unset) any value that doesn't match `/[Zz]|[+-]\d{2}:?\d{2}$/` (i.e., require an explicit offset), so ambiguous/local-time configs fail to `"unset"` (403 fallback) instead of landing on a wrong instant.

## Low Priority

**L1 — Non-null assertions on Supabase env vars mean total outage, not fail-closed, if misconfigured**
`proxy.ts:16-17` (and `utils/supabase/server.ts:12-13`, pre-existing pattern)
`process.env.NEXT_PUBLIC_SUPABASE_URL!` / `..._PUBLISHABLE_KEY!` — if either is unset, `createServerClient` is called with `undefined` on literally every request through the matcher (i.e., the whole app), which will throw outside the `try/catch` that only wraps `getUser()`. That's an unhandled exception on every navigation (full outage) rather than "fail closed for protected routes, public routes still render" as the comment above claims. Pre-existing pattern, not introduced by this feature, but the proxy.ts comment overstates the guarantee — the try/catch only covers the `getUser()` call, not client construction.
Fix: move client construction inside the try/catch, or validate these two envs at boot (e.g., a startup assertion) rather than per-request.

**L2 — Redirects preserve the original query string / hash**
`proxy.ts:90-100`
`redirectPreservingCookies` clones `request.nextUrl` and only overwrites `pathname`, so any query string on the blocked URL (e.g. `/todo?foo=bar`) rides along to `/login?foo=bar` or `/prelaunch?foo=bar`. Harmless today (neither destination page reflects arbitrary params unsafely — `login/page.tsx` only does a strict `=== "oauth"` check), but it's an easy landmine for whoever adds a param-reading feature to `/login` or `/prelaunch` later, since they'd inherit attacker-controlled query strings by default.
Fix: strip `search`/`hash` when building the redirect target unless a param is explicitly meant to be forwarded.

**L3 — Matcher has no allowance for future unauthenticated routes (e.g. health checks, webhooks)**
`proxy.ts:102-107`
The matcher excludes only static assets and `/auth/callback`. There's no `app/api/*` today, so this isn't live, but any future unauthenticated endpoint (health check, Stripe/webhook receiver, etc.) added under a normal path will be swept into the auth/launch gate and get redirected instead of executing. Architectural note for the next feature, not a bug in this one.

## Edge Cases Found
- Exact-instant boundary (`now === launchAt`): consistent "after" on both server (`getLaunchStatus`) and client (`remaining <= 0`) — verified no off-by-one.
- `/todo` vs `/todos`-style prefix confusion: `matchesRoute` is segment-safe (`===` or `startsWith(r + "/")`) — verified no leak via sibling-route prefix matching.
- Signed-out hitting `/auth/callback`: excluded from the matcher by design; callback sets session then issues its own same-origin-only redirect (`next` param is hardcoded `/todo` from `login/actions.ts`, and `route.ts:14-17` additionally guards against `//evil.com`-style open-redirect payloads even though it's never attacker-supplied today) — that redirect target is itself re-gated by `proxy.ts` on the next request, so an OAuth login during "before"/"unset" still correctly lands on `/prelaunch`, not `/todo`.
- `NEXT_PUBLIC_LAUNCH_AT` unset/unparseable: proxy treats `"unset"` same as `"before"` (confines to `/prelaunch`); page renders the plain 403 fallback — matches `clarifications.md` decision, no bypass to `/todo`.
- Invalid/NaN `launchAtMs` reaching `Countdown`: can't happen in practice — `page.tsx:39` guards `status === "unset" || !launchAt` before ever passing `launchAt.getTime()` to the client — but `countdown.tsx`'s own `Number.isFinite` guards are still correct defense-in-depth if that invariant is ever violated by a future refactor.

## Positive Observations
- `getUser()` used everywhere trust matters (proxy.ts:44, page.tsx:21, todo/page.tsx:11) — no reliance on unverified `getSession()`.
- Defense-in-depth pattern consistent with the existing `/todo` page: both proxy-level gating and a page-level re-check.
- Cookie-preservation-on-redirect follows the documented Supabase SSR pattern correctly (mutate `request.cookies` in `setAll`, rebuild `NextResponse.next`, then copy onto the redirect response).
- `prelaunch-dictionary.ts` reuses `getLocale` from `login-dictionary.ts` instead of duplicating cookie-reading logic — good DRY.
- Launch instant is parsed once server-side and shipped to the client as a plain epoch-ms number (`launchAtMs`), so there's no client-side re-parsing of the ISO string and thus no client/server timezone-parsing divergence — a good design choice given the timezone risk called out in M3.
- All files comfortably under the 200-line guideline.

## Recommended Actions
1. (M1) Avoid seeding `Countdown`'s initial digits from `Date.now()` during SSR; render a placeholder first frame and compute real values post-hydration, or `suppressHydrationWarning` on the digit spans.
2. (M3) Validate that `NEXT_PUBLIC_LAUNCH_AT` carries an explicit UTC offset/`Z`; otherwise treat as `"unset"` rather than silently trusting server-local-time parsing.
3. (L1) Move Supabase client construction inside `proxy.ts`'s try/catch (or validate required envs at boot) so the comment's "fail closed" claim actually holds for a missing-env scenario.
4. (L2) Strip query string/hash on gate redirects unless a specific param needs forwarding.
5. (M2) Optional: add a comment acknowledging client-clock-skew bounce behavior is accepted/by-design, so it isn't "rediscovered" as a bug later.

## Metrics
- Files reviewed: 5 (+ 4 cross-referenced)
- LOC reviewed: ~430 combined
- Type Coverage: not measured (no `tsc --noEmit` run — read-only review)
- Test Coverage: no test files found for these paths
- Linting Issues: not run (read-only review)

## Unresolved Questions
- Is there an intended max value for "days" display (3+ digit overflow) if `NEXT_PUBLIC_LAUNCH_AT` is set very far in the future? `padMin2` never truncates, so 3-digit days would render as 3 `DigitBox` tiles — confirm this is acceptable in the Figma spec vs. a layout assumption of exactly 2 tiles per unit.
- Confirm production deploy TZ (Docker base image / hosting platform) so M3's offset-enforcement recommendation can be scoped correctly (i.e., whether local-time parsing would currently even manifest as a real-world risk).

**Status:** DONE_WITH_CONCERNS
**Summary:** Gate matrix is correct and fails closed — no bypass, no redirect loop, no off-by-one at the launch instant. Concerns are Medium/Low: a plausible SSR/hydration mismatch in the countdown digits, no enforced timezone-offset validation on `NEXT_PUBLIC_LAUNCH_AT`, and a pre-existing non-null-assertion outage risk in `proxy.ts` that undercuts its own "fail closed" comment.
