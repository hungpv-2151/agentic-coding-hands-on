---
title: Shared Header/Footer + Layered Project Reorganization
status: completed
work_type: feature
discipline: interactive
branch: feat/homepage-saa
sdd: off
blockedBy: []
blocks: []
---

# Blueprint — Shared Header/Footer + Layered Reorganization

Original ask: extract the divergent header/footer of `/login` and `/` into shared components and
replace the homepage's static language button (`mm:I2167:9091;186:1696`) with the real cookie-wired
`LocaleSwitcher`. **Revised (whole-codebase):** land that on top of a layered project layout — shared
`components/`, `locales/`, `styles/`, `types/`, `utils/` at the repo root; `lib/` dissolved.

## Decisions (locked with user)
1. **`components/` at repo root** (sibling of `app/`), not `app/components/`. `@/*` → `./*` already resolves it.
2. **One configurable component** per element (`SiteHeader`/`SiteFooter`, `variant`-driven) — not per-page copies.
3. Homepage switcher becomes **functional** (cookie + `router.refresh()`); homepage body **stays VN**.
4. **Scope = whole codebase now.** All 3 i18n dictionaries, all inline styles, all domain types migrate; `lib/` removed.
5. **Styles = design tokens + keep Tailwind.** `styles/theme.css` maps the SAA palette to Tailwind v4 `@theme` tokens; components use named utilities (`bg-ink`, `text-gold`, `bg-gold/10`) instead of arbitrary `[#...]`. `styles/fonts.ts` holds ONE shared Montserrat instance (dedups 9 module-scope loads).
6. **i18n = per-locale-per-feature JSON + thin TS loaders.** `locales/{vi,en}/{login,home,prelaunch}.json` hold only text; `utils/i18n.ts` keeps `getLocale`/`getMessages`; types live in `types/i18n.ts`.
7. **`types/` + `utils/` now; `validations/` skipped** (no real validator surfaces — YAGNI). Domain/shared/exported types move to `types/`; single-use component prop interfaces stay co-located but import shared types.

## Target layout (root)
```
components/   ← SiteHeader, SiteFooter, LocaleSwitcher, LanguageSelector, icons (shared)
locales/      ← vi/{login,home,prelaunch}.json  ·  en/{login,home,prelaunch}.json
styles/       ← theme.css (tokens)  ·  fonts.ts (shared font instances)
types/        ← i18n.ts, navigation.ts, launch.ts, countdown.ts, awards.ts, account.ts, fab.ts
utils/        ← i18n.ts, launch.ts, locale-actions.ts  (+ existing supabase/)
app/          ← pages/routes only; lib/ deleted
```

## Phases
| # | Phase | File | Status | Depends |
|---|-------|------|--------|---------|
| 01 | Foundation: tokens, fonts, types, locales JSON, utils | [phase-01-foundation-layout.md](phase-01-foundation-layout.md) | ✓ Complete | — |
| 02 | Shared components (`components/` root) + LocaleSwitcher wired on home | [phase-02-shared-components.md](phase-02-shared-components.md) | ✓ Complete | 01 |
| 03 | Migrate consumers, tokenize colors, delete `lib/` + old files | [phase-03-migrate-consumers.md](phase-03-migrate-consumers.md) | ✓ Complete | 01, 02 |
| 04 | Verify: tsc + lint + build + tester + reviewer | [phase-04-verify.md](phase-04-verify.md) | ✓ Complete | 03 |

## Key dependencies / risks
- **`login-dictionary.ts` is the i18n core** (`Locale`, `getLocale`, `LOCALE_COOKIE`) — home + prelaunch import it. Splitting it (text→JSON, types→types/, fns→utils/) touches every locale consumer. Do it in phase 01 with re-exports intact until phase 03 rewires.
- **`proxy.ts` imports `lib/launch`** — must be rewired to `@/utils/launch` (edge runtime; verify no Node-only APIs leak).
- **Pixel fidelity**: every Figma class + `mm:` comment preserved; token swap must be value-identical (`bg-ink` === `#00101A`).
- **Regression surface is wide** (login/home/prelaunch/awards/kudos/profile) — phase 04 build+test is the gate. Red-team recommended before takumi.
- **Stacking context**: login header stays `z-30` above the hero (dropdown clickability).

## Out of scope
- Full homepage bilingualism; unifying logo/flag asset files; new features. `validations/` folder (nothing to validate).

## Outcome
All four phases completed successfully. Root-level `components/`, `locales/`, `styles/`, `types/`, and `utils/` folders established; `lib/` dissolved. Shared header/footer components variant-driven; homepage language switcher wired to cookie + refresh. All consumers rewired; colors tokenized (value-identical); fonts consolidated (9 Montserrat loads → 1 shared instance). Verification gate green: `tsc` + `lint` + `npm run build` all pass. Reviewer sign-off: APPROVE-WITH-NITS (0 blockers, token mapping verified exact). Tester: DONE_WITH_CONCERNS (structural parity confirmed on /login and /; pre-existing dev-only NEXT_LOCALE cookie handling logged as follow-up, not a regression). Post-review: dead `--color-fab-*` tokens removed from `styles/theme.css`.
