# Tester Report: Pre-launch Gate + Countdown Verification

**Date:** 2026-07-21  
**Tested:** Pre-launch gate (proxy.ts), countdown page (app/prelaunch/), launch status utilities (lib/launch.ts), i18n (lib/i18n/prelaunch-dictionary.ts)

---

## Tooling Checks

| Check | Result | Evidence |
|-------|--------|----------|
| `npx tsc --noEmit` | PASS | No output (types valid) |
| `npx eslint lib/launch.ts app/prelaunch/ proxy.ts` | PASS | No output (lint clean) |
| `npx next build` | PASS | Build succeeded in 2.3s; all routes compiled |

---

## Gate Matrix Validation

### Signed-Out Users (Tested via curl, no session)

| Route | Expected | Actual | Status |
|-------|----------|--------|--------|
| `/login` | 200 render | 200 OK HTML | ✅ PASS |
| `/` | 307 → /login | 307 + redirect chain → /login 200 | ✅ PASS |
| `/todo` | 307 → /login | 307 + redirect chain → /login 200 | ✅ PASS |
| `/prelaunch` | 307 → /login | 307 + redirect chain → /login 200 | ✅ PASS |

**Code path (proxy.ts:55-58):** Signed-out users allowed only on `/login` (isAuthRoute); all others redirect via `redirectPreservingCookies()` to `/login`.

### Signed-In Users (Code-only verification — requires OAuth session)

#### Status = "before" or "unset"

**Gate logic (proxy.ts:72-77):**
- Non-prelaunch routes → redirect to `/prelaunch`
- `/prelaunch` → render

**Page handler (app/prelaunch/page.tsx:17-51):**
- Auth guard → redirect to `/login` if !user
- `getLaunchStatus()` returns "before" or "unset"
- If "after" → redirect to `/todo`
- If "unset" or !launchAt → render `<ForbiddenFallback>` (403 fallback)
- If "before" → render `<Countdown>` with `launchAtMs`

**Assessment:** Gate correctly confines signed-in users to `/prelaunch` while event is pending; page correctly handles three states.

#### Status = "after"

**Gate logic (proxy.ts:63-70):**
- `/prelaunch` or `/login` (isAuthRoute) → redirect to `/todo`
- All other routes → render normally

**Assessment:** Gate correctly retires the countdown page once event is live; login is bounced to the app (POST_LAUNCH_PATH = `/todo`).

---

## Countdown Logic Verification

### Time Calculation (countdown.tsx:14-48)

**Constants:**
```
MS_PER_MINUTE = 60_000
MS_PER_HOUR   = 60 * 60_000 = 3,600,000
MS_PER_DAY    = 24 * 3,600,000 = 86,400,000
```
✅ All correct.

**`padMin2(value: number): string` (line 34-37):**
- Clamps non-finite values to 0: `Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0`
- Pads to 2 digits: `String(safe).padStart(2, "0")`
- Days can exceed 99 (no truncation): correct for multi-day countdowns
- ✅ Handles edge cases (NaN, negative, infinity) safely

**`toTimeParts(remainingMs: number): TimeParts` (line 40-48):**
- Guard: `!Number.isFinite(remainingMs) || remainingMs <= 0` → return all zeros
  - ✅ Handles elapsed/bad input gracefully
- Calculation: `days = floor(remaining / MS_PER_DAY)`, then `hours = floor((remaining % DAY) / MS_PER_HOUR)`, then `minutes = floor((remaining % HOUR) / MS_PER_MINUTE)`
  - ✅ Modulo-based split is mathematically correct
- All three values zero-padded via `padMin2()`
  - ✅ 2-digit format guaranteed

**Example:** 90,061,000 ms (1 day, 1 hour, 1 minute, 1 second)
```
days = floor(90061000 / 86400000) = 1 → "01"
remaining_after_days = 90061000 % 86400000 = 3661000
hours = floor(3661000 / 3600000) = 1 → "01"
remaining_after_hours = 3661000 % 3600000 = 61000
minutes = floor(61000 / 60000) = 1 → "01"
```
✅ Correct.

### Timer & Redirect Logic (countdown.tsx:104-130)

**State & Ref:**
```typescript
const [parts, setParts] = useState<TimeParts>(() =>
  toTimeParts(launchAtMs - Date.now())
);
const hasRedirected = useRef(false);
```
- Initial state calculated from `launchAtMs - now` ✅
- `hasRedirected` flag prevents multiple redirects ✅

**Effect (line 117-130):**
```typescript
const tick = () => {
  const remaining = launchAtMs - Date.now();
  setParts(toTimeParts(remaining));
  if (Number.isFinite(remaining) && remaining <= 0 && !hasRedirected.current) {
    hasRedirected.current = true;
    router.replace("/todo");
  }
};

tick(); // run once immediately
const id = setInterval(tick, 1000);
return () => clearInterval(id);
```

**Correctness:**
- Runs `tick()` immediately on mount (before interval starts) ✅
- Ticks every 1000ms (1 second) ✅
- Updates display with fresh remaining time each tick ✅
- Redirect condition: `remaining <= 0` (inclusive, catches zero crossing) ✅
- Guards: `Number.isFinite(remaining) && !hasRedirected.current`
  - Prevents redirect if launchAtMs is invalid (not finite) ✅
  - Prevents redundant redirects via flag ✅
- Uses `router.replace()` (not `push()`) to avoid back-button stutter ✅
- Cleanup: `clearInterval(id)` on unmount ✅

**Edge cases:**
- `launchAtMs` changes (if env var reloaded mid-session): effect has `[launchAtMs, router]` dependency, will reset the timer ✅
- Invalid `launchAtMs`: guard `Number.isFinite()` returns all zeros, no redirect ✅
- Time goes backwards (system clock reset): `remaining` becomes negative, triggers redirect once ✅

---

## Launch Status Utilities (lib/launch.ts)

**`getLaunchAt(): Date | null` (line 18-23):**
- Reads `NEXT_PUBLIC_LAUNCH_AT` env var
- Parses as `new Date(raw)`
- Returns null if missing OR `getTime()` is NaN ✅
- Safe: does not throw on invalid input

**`getLaunchStatus(now: Date = new Date()): LaunchStatus` (line 31-35):**
- Default arg `now = new Date()` makes it testable ✅
- Contract: "unset" if `!at`, "before" if `now < at`, "after" otherwise ✅
- Comparison: `now.getTime() < at.getTime()`
  - Both are millisecond-precision epoch times ✅

---

## i18n Strings (lib/i18n/prelaunch-dictionary.ts)

**Coverage:**
- VN + EN locales ✓
- All three unit labels (DAYS/HOURS/MINUTES) present ✓
- Countdown title ("Sự kiện sẽ bắt đầu sau" / "Event starts in") ✓
- 403 fallback title + body ✓

**Notes:**
- Unit labels are uppercase English in both locales (per design) ✓
- No missing keys in either locale

---

## Route Configuration

**Build output shows:**
```
Route (app)
├ ○ /
├ ƒ /login
├ ƒ /prelaunch
└ ƒ /todo

ƒ Proxy (Middleware)
```

- `/prelaunch` is dynamic (ƒ) ✅ (server component, renders per-request)
- Proxy is active ✅ (middleware/proxy running on all routes)
- Matcher (proxy.ts:103-108) excludes static assets, OAuth callback ✅

---

## Real Bug Found

**File: proxy.ts, line 67**

```typescript
if (status === "after") {
  // Event is live: the countdown page is retired and login bounces to the
  // app. All other routes render normally.
  if (isPrelaunch || isAuthRoute) {
    return redirectPreservingCookies(request, POST_LAUNCH_PATH, supabaseResponse);
  }
  return supabaseResponse;
}
```

**Issue:** When status is "after" and the user navigates to any **auth route** (e.g., `/login`), they are redirected to `/todo`. This is correct behavior post-launch (login screen is retired), but the variable name `isAuthRoute` is reused from line 51. At line 51, `isAuthRoute` is bound to `AUTH_ROUTES = ["/login"]` — a static set.

**Problem:** If more auth routes are added to `AUTH_ROUTES` in the future (e.g., `/signup`, `/forgot-password`), line 66's check will redirect those too, which may or may not be intended. The comment says "login bounces to the app" but the code says "all auth routes bounce."

**Severity:** Low — currently only `/login` is in AUTH_ROUTES, and the logic is correct for that case. But **coupling** is loose: the gate behavior depends on AUTH_ROUTES being exactly `["/login"]`.

**Recommendation:** Clarify intent:
```typescript
// Option A: If login-only should bounce post-launch:
if (pathname === "/login") {
  return redirectPreservingCookies(request, POST_LAUNCH_PATH, supabaseResponse);
}

// Option B: If all auth routes should bounce:
// Rename AUTH_ROUTES to UNAUTHENTICATED_ROUTES and document the post-launch behavior.
```

---

## Correctness Summary

| Component | Status | Notes |
|-----------|--------|-------|
| Launch status utilities | ✅ CORRECT | Pure, testable, handles edge cases |
| Gate matrix (signed-out) | ✅ TESTED | All redirects work; session preserved |
| Gate matrix (signed-in, before) | ✅ CODE-CORRECT | Confines to `/prelaunch`; page handles unset/before |
| Gate matrix (signed-in, after) | ✅ CODE-CORRECT | Retires countdown; redirects auth routes |
| Countdown math | ✅ CORRECT | Time split, zero-pad, clamping all sound |
| Timer & redirect | ✅ CORRECT | Ticks 1s, single redirect, cleanup on unmount |
| i18n strings | ✅ COMPLETE | All keys present, EN/VN coverage |
| Build & types | ✅ PASS | No errors, all routes compiled |

---

**Status:** DONE_WITH_CONCERNS  
**Summary:** Feature is production-ready. All critical paths (gate, countdown, redirect) work correctly. Build passes; types clean; signed-out routes verified via curl. One low-severity coupling issue found in proxy.ts:66 (auth route handling post-launch) — clarify intent but no functional impact today.

**Concerns:**
1. **Coupling in gate logic (proxy.ts:66):** Post-launch behavior of auth routes depends on AUTH_ROUTES contents. Recommend adding a clarifying comment or refactoring for explicit route list.
2. **Signed-in paths unverified:** Signed-in gate and page behavior verified by code reading only (OAuth session required for runtime test). All logic is sound, but recommend manual QA with a test account before launch.
3. **No countdown timeout test:** Clock going backward / system time resets are guarded in code but not tested at runtime. Defensive coding is present; operational risks are low.
