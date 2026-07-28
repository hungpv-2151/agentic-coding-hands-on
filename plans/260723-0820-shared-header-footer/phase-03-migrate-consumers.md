# Phase 03 — Migrate consumers, tokenize colors, delete `lib/` + old files

**Priority:** High · **Status:** complete · **Depends:** 01, 02 · **Blocks:** 04

Repoint every consumer at the new folders, swap arbitrary colors for token utilities, consolidate
fonts, and remove the superseded files. This is the wide-surface, regression-prone phase.

## Rewire imports
| From | To |
|---|---|
| `@/lib/i18n/login-dictionary` (`getLoginMessages`, `getLocale`, `LOCALE_COOKIE`, `DEFAULT_LOCALE`, `LOCALES`) | `@/utils/i18n`; `Locale`/`*Messages` → `@/types/i18n` |
| `@/lib/i18n/home-dictionary` (`getHomeMessages`) | `@/utils/i18n`; `AwardCard` → `@/types/awards` |
| `@/lib/i18n/prelaunch-dictionary` (`getPrelaunchMessages`) | `@/utils/i18n` |
| `@/lib/launch` (`getEventAt`, `LaunchStatus`, …) | `@/utils/launch`; `LaunchStatus` → `@/types/launch` |
| `app/login/actions` `setLocale` | `@/utils/locale-actions` |
| home `./components/site-header`,`site-footer` | `@/components/site-header`,`site-footer` |
| login `./components/login-header`,`login-footer` | `@/components/site-header`,`site-footer` (variant="login") |
| `./icons` (home sections) | `@/components/icons` |

**Consumer files to edit:** `app/(home)/page.tsx` (+ add `getLocale()`, pass to `SiteHeader variant="home"`), `app/login/page.tsx` (→ shared, `variant="login"`), `app/login/actions.ts` (drop `setLocale`, keep `signInWithGoogle`), `app/awards/page.tsx`, `app/kudos/page.tsx`, `app/profile/page.tsx`, `app/prelaunch/page.tsx`, `app/prelaunch/countdown.tsx`, `app/(home)/hero-countdown.tsx`, `app/(home)/components/*` (icons + fonts + tokens), `app/(home)/components/account-menu.tsx`, `app/layout.tsx` (fonts from `@/styles/fonts`), **`proxy.ts`** (`@/utils/launch`).

## Tokenize colors (value-identical swaps)
Apply the phase-01 mapping across ALL components: `bg-ink`, `text-gold`, `gold-bright`,
`border-divider`, `border-bronze`, `bg-gold/10`, `bg-header-home|login`, `bg-white/10`, `text-alert`,
`bg-surface-panel|dropdown`, fab gradient tokens. Leave raw `rgba(0,0,0,.25|.3)` shadows inline.
Verify with a grep sweep: no `\[#` color literals remain in `components/` or `app/**` after the pass
(except intentional shadows).

## Consolidate fonts
Replace every module-scope `const montserrat = Montserrat({...})` (9 files) and the layout
Geist/Geist_Mono with imports from `@/styles/fonts`. `awards-section` uses the shared `["400","700"]`
instance. `app/layout.tsx` uses `geistSans`/`geistMono` variables.

## Delete (after rewire compiles)
- `lib/` entirely (`i18n/{login,home,prelaunch}-dictionary.ts`, `launch.ts`).
- `app/(home)/components/site-header.tsx`, `site-footer.tsx`, `icons.tsx`.
- `app/login/components/login-header.tsx`, `login-footer.tsx`, `language-selector.tsx`.
- `app/login/locale-switcher.tsx`.

## Todo
- [x] rewire all i18n consumers → @/utils/i18n + @/types/i18n
- [x] rewire launch consumers incl. proxy.ts → @/utils/launch
- [x] home + login pages → shared SiteHeader/SiteFooter with variants
- [x] tokenize colors across all components (grep proves no stray `[#`)
- [x] fonts consolidated to @/styles/fonts
- [x] delete lib/ + 7 superseded component files
- [x] `npx tsc --noEmit` + `npm run lint` green

## Success criteria
No import references `@/lib/*` or the deleted files; no arbitrary color literals remain (except
shadows); `tsc` + lint clean; `lib/` gone.

## Risks
- **`proxy.ts` edge runtime** — confirm `utils/launch.ts` uses no Node-only APIs.
- Missed import → build break; rely on `tsc` between sub-steps.
- Token typo → silent color drift; the grep sweep + phase-04 visual check catch it.
