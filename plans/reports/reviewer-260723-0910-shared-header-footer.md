# Adversarial Review — Shared Header/Footer + Layered Reorganization

Branch `feat/homepage-saa`, diff vs `HEAD` (`a8bafed`). Reviewed against
`plans/260723-0820-shared-header-footer/plan.md` + phase-01..04.

## Method
- Diffed every changed/moved file against the pre-refactor original (`git show HEAD:<path>`
  for deleted files).
- Cross-checked `styles/theme.css` token values against phase-01's mapping table and every
  `bg-[#...]`/`text-[#...]`/`rgba(...)` literal it claims to replace.
- Ran `npx tsc --noEmit`, `npm run lint`, `npm run build` — all green (see Verification below).
- Ran the phase-04 grep gates myself.

## Token fidelity — CONFIRMED value-identical
`styles/theme.css` vs originals, checked one-by-one:

| Token | theme.css | Original literal | Match |
|---|---|---|---|
| `--color-ink` | `#00101a` | `#00101A` (login/page.tsx, home/page.tsx, prelaunch, coming-soon, hero-countdown, kudos, hero-section, google-login-button) | ✓ (case-insensitive) |
| `--color-gold` | `#ffea9e` | `#FFEA9E` (hero-section, awards-section, account-menu GOLD unused-swap n/a, award-card, kudos-section, google-login-button, coming-soon's `home` link uses gold-bright not gold — correct, see below) | ✓ |
| `--color-gold-bright` | `#fae287` | `#FAE287` (account-menu hover, award-card box-shadow left inline — correct, coming-soon "home" button bg) | ✓ |
| `--color-divider` | `#2e3940` | `#2E3940` (awards-section divider, site-footer border-t, login footer border-t) | ✓ |
| `--color-bronze` | `#998c5f` | `#998C5F` (hero-section CTA border, account-menu dropdown border) | ✓ |
| `--color-alert` | `#d4271d` | `#D4271D` (header notification dot) | ✓ |
| `--color-surface-panel` | `#0b0f12` | `#0b0f12` (login dropdown bg, language-selector) | ✓ |
| `--color-surface-dropdown` | `#00070c` | `#00070C` (account-menu dropdown bg) | ✓ |
| `--color-header-home` | `rgba(16,20,23,0.8)` | `rgba(16,20,23,0.8)` (home header bg) | ✓ |
| `--color-header-login` | `rgba(11,15,18,0.8)` | `rgba(11,15,18,0.8)` (login header bg) | ✓ |
| `--color-fab-*` | `#e73928/#b72927/#7e1e30` | not diffed here (fab component keeps its own `GOLD`/`INK`/`RED` inline consts, doesn't consume these tokens — see Minor #1) | n/a |
| `--color-kudos-panel` | `#0f0f0f` | `#0F0F0F` (kudos-section panel bg, git show confirms) | ✓ **confirmed** |

No mismatches found. `bg-gold/10`, `bg-gold/20`, `bg-gold-bright/10` opacity-suffix usages all
resolve to the same `rgba(255,234,158,0.10|0.20)` / `rgba(250,226,135,0.10)` the originals wrote
out literally. Inline gradient/shadow `style={{...}}` values (hero-section, login/page.tsx,
prelaunch/countdown, countdown-placeholder) were intentionally left un-tokenized per phase-01/03
scope and are **byte-identical** to the originals (diffed, no drift).

## SiteHeader / SiteFooter variant parity — CONFIRMED
- `components/site-header.tsx`: `login` variant keeps `z-30` (dropdown-above-hero comment
  preserved verbatim), `home` variant keeps `z-20`. Both bg tokens, padding (`px-6 py-3 sm:px-10
  lg:px-36`), logo sizes, nav config, and `mm:` comments match the deleted
  `login-header.tsx`/`site-header.tsx` exactly. Static language button
  (`mm:I2167:9091;186:1696`) correctly replaced by `<LocaleSwitcher>` in **both** variants.
  `DefaultAccountButton` intentionally dropped (phase-02 decision — "account is always a slot");
  the sole caller (`app/(home)/page.tsx`) always supplies `accountSlot`, so no null-render case
  exists in practice.
- `components/site-footer.tsx`: `login` variant keeps `z-10`, centered copyright, same
  `border-divider`, same `px-6 py-6 sm:px-[90px] sm:py-10`. `home` variant keeps logo+nav+copyright
  row, `border-divider`, fonts (`montserrat`/`montserratAlternates`) from `@/styles/fonts`. No
  dropped classNames or spacing found in a line-by-line diff against both deleted originals.

## i18n split — CONFIRMED
All six `locales/{vi,en}/{login,home,prelaunch}.json` diffed key-for-key and string-for-string
against `lib/i18n/*-dictionary.ts` (via `git show HEAD:...`) — **exact match**, including the
`awards.cards` array (6 cards, both locales). `utils/i18n.ts` preserves the same async
`{locale, t}` return contract for all three getters, same `getLocale()` cookie-read logic
(`NEXT_LOCALE` cookie, default `"vi"` unless exactly `"en"`), same `DEFAULT_LOCALE`/`LOCALE_COOKIE`/
`LOCALES` exports. `types/i18n.ts` shapes match the original inferred types field-for-field.

## Server/client boundary + actions — CONFIRMED
- `components/locale-switcher.tsx` — `"use client"` present, identical `startTransition` +
  `router.refresh()` logic to the deleted `app/login/locale-switcher.tsx`.
- `utils/locale-actions.ts` — `"use server"` present, `setLocale` cookie options
  (`path:"/"`, `maxAge: 60*60*24*365`, `sameSite:"lax"`) byte-identical to the original inline in
  `app/login/actions.ts`.
- `app/login/actions.ts` — `setLocale` correctly dropped, `signInWithGoogle` body untouched, no
  dangling import of the old `LOCALE_COOKIE`/`Locale` from `@/lib/i18n/login-dictionary`.
- `proxy.ts` — only the import line changed (`@/lib/launch` → `@/utils/launch`); `utils/launch.ts`
  body is a pure move, no Node-only APIs (only `process.env`, `Date`, `Number.isNaN` — all
  Edge-safe).

## Font consolidation — CONFIRMED
`styles/fonts.ts` `montserrat` uses `weight: ["400","700"]` (awards-section's 400 caption need
covered), `montserratAlternates` weight `"700"`, `geistSans`/`geistMono` variable names and subsets
match `app/layout.tsx`'s original config exactly. Grep sweep (`= Montserrat(`) across
`app/`+`components/` returns empty — all 9 former module-scope loads now import the shared
instance.

## Grep gates (phase-04) — all pass
```
grep -rn "@/lib/" app components proxy.ts   → empty
ls lib/                                      → No such file or directory (fully deleted)
grep -rn "\[#" components app                → empty
grep -rln "= Montserrat(" app components     → empty
```

## Verification run
- `npx tsc --noEmit` → clean, zero errors.
- `npm run lint` → clean, zero errors/warnings.
- `npm run build` → production build succeeds; all routes compile (`/`, `/login`, `/awards`,
  `/kudos`, `/profile`, `/prelaunch`, `/auth/callback`, `/todo`); no RSC-boundary or edge-runtime
  errors surfaced.
- File sizes: every new file well under the 200-line cap (largest is `site-header.tsx` at 111
  lines).

## Findings

### Blocker
None.

### Major
None.

### Minor
1. **`components/icons.tsx` (fab tokens unused)** — `--color-fab-from/via/to` were added to
   `styles/theme.css` (per phase-01 mapping) but `app/(home)/components/floating-action-button.tsx`
   still keeps its own inline `GOLD`/`INK`/`RED` string constants and gradient `style={{...}}`
   rather than consuming the new tokens. Not a behavior bug (values match, `#FFEA9E`/`#00101A`/
   `#D4271D` line up with `--color-gold`/`--color-ink`/`--color-alert` respectively — the FAB
   itself doesn't even reference `--color-fab-*` at all in this diff), but it means the
   `--color-fab-*` tokens are currently dead code — nothing in the diff wires the gradient to
   them. Not scope-breaking since phase-03 didn't list `floating-action-button.tsx` for the
   fab-gradient swap explicitly, but worth a follow-up ticket so the tokens aren't just unused
   surface area. `app/(home)/components/floating-action-button.tsx:10-12`, `styles/theme.css:18-20`.
2. **`types/countdown.ts` `TimeParts.reached` widened from required to optional.** Original
   `hero-countdown.tsx` had `reached: boolean` (required); shared type now has `reached?: boolean`
   so `app/prelaunch/countdown.tsx` (which never sets `reached`) can reuse the same interface.
   Verified both `toTimeParts()` construction sites in `hero-countdown.tsx` (`types/countdown.ts`
   consumer) still set `reached` explicitly (`true`/`false`) in every branch, so there's **no
   runtime behavior change** today — but the type no longer forces future edits to hero-countdown
   to keep setting it, so a later refactor could silently drop it without a compile error.
   `types/countdown.ts:9`, `app/(home)/hero-countdown.tsx:31,44`.

### Nit
- None beyond the above — comments/`mm:` tags are preserved everywhere I checked.

## Explicit token-mapping-table confirmation
**Value-identical, confirmed.** Every token in phase-01's table was traced to at least one real
call site and matches the pre-refactor literal exactly (case differences only, e.g.
`#0F0F0F`→`#0f0f0f`, which is semantically identical in CSS/Tailwind).

## Verdict: **APPROVE-WITH-NITS**

Zero behavior-changing defects found. The two Minor items are hygiene/type-safety observations,
not regressions — safe to ship as-is; worth a fast follow-up if the team wants to close them.

## Unresolved questions
- No `test`/`jest`/`vitest` script exists in `package.json` and no existing app test suite was
  found — phase-04's "tester subagent — run the suite; add/adjust tests" step could not be
  verified as executed. Confirm whether test coverage for `SiteHeader`/`SiteFooter` variants and
  `utils/i18n` loaders was added elsewhere, or whether that step is still pending before this
  lands.
- `docs/system-architecture.md` folder-layout doc-writer follow-up (phase-04 todo) — not
  reviewed here (out of reviewer scope) but flagging since phase-04 lists it as a completion
  criterion.

**Status:** DONE
**Summary:** Full adversarial pass on the shared-header/footer + layered-reorg refactor — token
mapping is value-identical, header/footer variant parity holds, i18n split preserves every
key/string, server/client/action boundaries are unchanged, tsc/lint/build all pass, and the
phase-04 grep gates are clean. Two minor, non-behavior-affecting findings noted (unused fab
tokens, widened `TimeParts.reached` optionality). No blockers or majors.
