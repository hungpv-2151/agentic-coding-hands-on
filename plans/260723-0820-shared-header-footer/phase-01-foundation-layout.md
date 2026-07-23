# Phase 01 — Foundation: tokens, fonts, types, locales, utils

**Priority:** High · **Status:** complete · **Depends:** — · **Blocks:** 02, 03

Stand up the new root folders and their leaf files. No consumer is rewired yet (phase 03 does that);
keep old `lib/` files in place with re-exports so the build stays green between phases.

## Related code files
**Create**
- `styles/theme.css` — Tailwind v4 `@theme` design tokens (palette below).
- `styles/fonts.ts` — shared `next/font` instances (dedups 9 module-scope Montserrat loads).
- `types/i18n.ts` — `Locale`, `LoginMessages`, `HomeMessages`, `PrelaunchMessages`.
- `types/navigation.ts` — `HeaderNavLink`, `FooterNavLink`.
- `types/launch.ts` — `LaunchStatus`.
- `types/countdown.ts` — `TimeParts` (shared by home `hero-countdown` + `prelaunch/countdown`).
- `types/awards.ts` — `AwardCard`, `AwardCardData`.
- `types/account.ts` — `AccountMenuLabels`; `types/fab.ts` — `FloatingActionButtonLabels`.
- `locales/vi/{login,home,prelaunch}.json`, `locales/en/{login,home,prelaunch}.json` — text only.
- `utils/i18n.ts` — `LOCALE_COOKIE`, `DEFAULT_LOCALE`, `LOCALES`, `getLocale`, `getLoginMessages`, `getHomeMessages`, `getPrelaunchMessages` (read JSON, return typed bundles).
- `utils/launch.ts` — moved body of `lib/launch.ts`.
- `utils/locale-actions.ts` — `"use server"` `setLocale` (lifted from `app/login/actions.ts`).

**Read for context:** `lib/i18n/*.ts`, `lib/launch.ts`, `app/globals.css`, `app/layout.tsx`.

## Design tokens — `styles/theme.css`
Add under the existing `@import "tailwindcss"` chain (import into `app/globals.css` or `app/layout.tsx`).
Value-identical to current arbitrary values:
```css
@theme {
  --color-ink:          #00101A;             /* primary dark bg (19×) */
  --color-gold:         #FFEA9E;             /* gold text/accent (17×) */
  --color-gold-bright:  #FAE287;             /* selected/glow gold (9×) */
  --color-divider:      #2E3940;             /* borders/dividers (4×) */
  --color-bronze:       #998C5F;             /* subtle borders (3×) */
  --color-alert:        #D4271D;             /* notification dot */
  --color-surface-panel:   #0b0f12;          /* login dropdown bg */
  --color-surface-dropdown:#00070C;          /* account dropdown bg */
  --color-header-home:  rgba(16,20,23,0.8);
  --color-header-login: rgba(11,15,18,0.8);
  --color-fab-from:     #E73928;             /* fab gradient */
  --color-fab-via:      #B72927;
  --color-fab-to:       #7E1E30;
}
```
Mapping applied in phase 03: `bg-[#00101A]`→`bg-ink`, `text-[#FFEA9E]`→`text-gold`, `#FAE287`→`gold-bright`,
`border-[#2E3940]`→`border-divider`, `border-[#998C5F]`→`border-bronze`,
`rgba(255,234,158,0.10)`→`bg-gold/10`, header bgs→`bg-header-home`/`bg-header-login`.
`rgba(255,255,255,0.10)`→`bg-white/10`, `rgba(0,0,0,0.25|0.3)` shadows stay inline (native).

## Shared fonts — `styles/fonts.ts`
One instance each; `["400","700"]` covers awards-section (needs 400) and every `font-bold` 700 site:
```ts
import { Montserrat, Montserrat_Alternates, Geist, Geist_Mono } from "next/font/google";
export const montserrat = Montserrat({ weight: ["400","700"], subsets: ["latin","vietnamese"] });
export const montserratAlternates = Montserrat_Alternates({ weight: "700", subsets: ["latin","vietnamese"] });
export const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
export const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
```
Recommended by `node_modules/next/dist/docs/.../font.md` ("load in one place, import where needed").

## i18n split contract
- JSON carries ONLY the string tables (e.g. `loginMessages.vi` → `locales/vi/login.json`). Keep exact keys/values.
- `utils/i18n.ts` imports the JSON (typed via `types/i18n.ts`) and re-implements `getLocale` (reads `NEXT_LOCALE` cookie), `getLoginMessages`, `getHomeMessages`, `getPrelaunchMessages`.
- `home`/`prelaunch` message types derive from the JSON shape; `Locale = "vi" | "en"`.
- `AwardCard[]` data currently inside `homeMessages.vi.awards.cards` moves with the home JSON.

## Bridge (keep build green)
Until phase 03 rewires imports, leave `lib/i18n/*.ts` and `lib/launch.ts` as **thin re-export shims**
pointing at the new `utils/`/`types/` (or leave untouched and delete in phase 03). Prefer shims so
`tsc` passes at each phase boundary.

## Todo
- [x] styles/theme.css tokens (value-identical) + import wired
- [x] styles/fonts.ts shared instances
- [x] types/* domain files
- [x] locales/{vi,en}/*.json (text extracted, keys preserved)
- [x] utils/i18n.ts loaders + utils/launch.ts + utils/locale-actions.ts
- [x] lib/* reduced to re-export shims (temporary)
- [x] `npx tsc --noEmit` green

## Success criteria
New folders exist and compile; `tsc` clean; no runtime behavior change yet (consumers still hit shims).

## Risks
- JSON typing: keep `as const`-equivalent typing via `types/i18n.ts` so `t.hero.days` etc. stay literal-safe.
- Font subset/weight must match originals exactly to avoid layout shift.
