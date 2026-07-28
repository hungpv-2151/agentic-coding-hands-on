# Plan — Login Page (/login) with Supabase

**Discipline:** interactive · **SDD:** off · **MoMorph:** yes (1 screen) · **Branch:** feat/login-page-supabase

Screen: Login — https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/GzbNeVGJHz
Decisions: see [clarifications.md](./clarifications.md)

## Goal
Pixel-faithful SAA 2025 login screen at `/login` with Supabase Google OAuth (+ dev email fallback),
lightweight VN/EN switch, and a minimal protected `/todo` target. All redirects via Next 16 `proxy.ts`.

## Two-track execution (parallel, no blocking merge)

### Track A — UI (background `implementer` + momorph-implement-design)
Pixel-perfect screen from Figma; downloads real assets. **Owns:**
- `app/login/page.tsx` (server component — assembles screen, accepts locale strings)
- `app/login/components/`: `login-header.tsx`, `language-selector.tsx`, `login-hero.tsx`,
  `google-login-button.tsx`, `login-footer.tsx` (all **presentational** — props/callbacks, NO Supabase imports)
- `public/` assets (hero artwork, Sun* logo, Google icon, VN flag)

### Track B — Backend/auth/i18n (orchestrator, main thread). **Owns:**
- `utils/supabase/{client,server}.ts` — @supabase/ssr browser + server clients
- `proxy.ts` (root) — protect `/todo`, bounce authed users off `/login`, session refresh
- `app/auth/callback/route.ts` — OAuth code exchange → `/todo`
- `app/login/actions.ts` — `signInWithGoogle`, `signInWithEmail` (dev), `setLocale`
- `app/todo/page.tsx` + `logout` action — minimal protected page
- `lib/i18n/login-dictionary.ts` — VN/EN strings + `getLocale()`
- `supabase/config.toml` — `[auth.external.google]`; `.env.example` + `.env.local`; add deps

### Integration (orchestrator, incremental)
Wire login button → `signInWithGoogle` action (loading/error), selector → `setLocale`,
page strings ← dictionary keyed by NEXT_LOCALE cookie.

## Stages
1. [done] Blueprint + spawn Track A
2. [done] Track B backend plumbing (parallel with A)
3. [done] Integration — build/tsc/eslint clean
4. [done] Temper — tester: PASS, no defects (Playwright smoke + build)
5. [done] Inspect — reviewer: DONE_WITH_CONCERNS → all findings fixed:
   - Critical: open-redirect in callback (`next` validated); dev email action server-gated to non-prod
   - High: sign-in/sign-up fall-through now checks session; config flips documented LOCAL-DEV ONLY
   - Medium/Low: segment-safe route match; corrected fail-closed comment; log getUser errors
6. [in progress] Deliver — awaiting user seal (commit)

## Reports
- reports/tester-260720-1823-login.md
- reports/reviewer-260720-1823-login.md

## Key constraints
Next 16: `proxy.ts` not `middleware.ts`; `await cookies()`; Tailwind v4; React 19; Geist; dark theme.
Supabase local API :54321; Next dev :3000; site_url localhost:3000.
