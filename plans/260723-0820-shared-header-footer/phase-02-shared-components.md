# Phase 02 — Shared components (`components/` root) + LocaleSwitcher on home

**Priority:** High · **Status:** complete · **Depends:** 01 · **Blocks:** 03

The original core task, now landing in the root `components/` folder and consuming the phase-01
tokens/fonts/types. Both header and footer become one `variant`-driven server component each.

## Related code files
**Create (in `components/`)**
- `components/site-header.tsx` — unified header, variants `login` | `home`.
- `components/site-footer.tsx` — unified footer, variants `login` | `home`.
- `components/locale-switcher.tsx` — moved from `app/login/locale-switcher.tsx`; imports `@/components/language-selector`, `@/utils/locale-actions` (setLocale), `Locale` from `@/types/i18n`.
- `components/language-selector.tsx` — moved from `app/login/components/language-selector.tsx`; uses `Locale` from `@/types/i18n`.
- `components/icons.tsx` — moved from `app/(home)/components/icons.tsx` (shared by header + home sections; phase 03 rewires home consumers).

**Read for context:** all six current header/footer/switcher files (see plan.md deletion list), `types/navigation.ts`, `types/i18n.ts`.

## `SiteHeader({ variant, locale, navLinks?, hasNotification?, accountSlot? })` (server component)
| variant | logo | nav | right cluster | shell |
|---|---|---|---|---|
| `login` | static `/login/sun-logo.png` (non-interactive) | — | `LocaleSwitcher` | `bg-header-login` z-30, default font |
| `home` | `Link`→`/` `/home/sun-logo.png` | 3 `navLinks` | `LocaleSwitcher` + bell + `accountSlot` | `bg-header-home` z-20, `montserrat` |

- Language object = `LocaleSwitcher` in **both** variants (replaces the static `mm:I2167:9091;186:1696` button).
- Bell = `IconBell` from `@/components/icons`; drop `IconChevronDown`/`IconUserProfile`/`DefaultAccountButton` (switcher owns its chevron, account is always a slot).
- `navLinks` default (home): About SAA 2025 (active) · Award Information→/awards · Sun* Kudos→/kudos.
- `HeaderNavLink` type from `@/types/navigation`.

## `SiteFooter({ variant, copyright, navLinks? })` (server component)
| variant | content | shell |
|---|---|---|
| `login` | centered copyright only | `px-6 py-6 sm:px-[90px] sm:py-10` z-10, default font |
| `home` | logo + nav + copyright row | `px-6 py-10 sm:px-10 lg:px-22`, `montserrat` + `montserratAlternates` |

- `FooterNavLink` from `@/types/navigation`; home default nav incl. highlighted "Award Information" + "Tiêu chuẩn chung".
- Fonts from `@/styles/fonts`; colors via tokens (`border-divider`, `bg-gold/10`).

## LocaleSwitcher wiring
- `components/locale-switcher.tsx` stays `"use client"`; `onChange` → `setLocale(next)` + `router.refresh()`.
- Keeps `/login/*` flag+chevron assets (only source with both VN + EN flags).

## Todo
- [x] move icons.tsx → components/ (home consumers rewired in phase 03)
- [x] move language-selector + locale-switcher → components/ (retarget imports to @/types, @/utils)
- [x] components/site-header.tsx (both variants, LocaleSwitcher wired, tokens+fonts)
- [x] components/site-footer.tsx (both variants, tokens+fonts)
- [x] each file < 200 lines; every Figma class + `mm:` comment preserved
- [x] `npx tsc --noEmit` green

## Success criteria
Both shared components compile and render pixel-identical to the originals per variant; homepage
switcher opens the VN/EN dropdown and calls `setLocale` + refresh.

## Risks
- Server→client seam: `SiteHeader` (server) renders `LocaleSwitcher`/`AccountMenu` (client) via props/slots — valid RSC pattern (confirmed in Next docs).
- Preserve login header `z-30` (dropdown must paint above the hero).
