# Refactor: nav highlight · shared assets · homepage i18n · profile button

Branch: `feat/homepage-saa` · Discipline: interactive · SDD: off · Next 16.2.10 (App Router)

## Goal
Refactor the SAA site: correct active-nav highlighting, full EN/VN homepage
localization, consolidated shared asset folders, reordered header controls, and a
corrected user-profile button.

## Decisions (validated)
- EN scope: **auto-translate everything**, including the Root Further story. Award-name
  graphics stay VN (no replacement raster assets exist).
- Assets → `public/assets/images/` (raster) + `public/assets/icons/` (svg). The 3
  home/login basename collisions are byte-identical → flatten to one shared file.

## Status: ✅ Complete (2026-07-27) — tsc ✓ · eslint ✓ · next build ✓ · review 0 critical/high

## Phases (all done)
1. **Assets** — move `public/{home,login,prelaunch}/*` → `assets/{images,icons}`; add
   `user-profile-icon.svg`; rewrite every `/home|/login|/prelaunch` reference.
2. **Active nav** — new client `components/site-nav.tsx` (`usePathname`), variant
   header|footer. Footer active = `bg-gold/10` + white text +
   `box-shadow 0 0 6px #FAE287, 0 4px 4px rgba(0,0,0,.25)`. Header active = existing gold+glow.
3. **Header order + profile** — right cluster Notice→Language→Profile, gap 16px.
   Profile button: border `1px solid #998c5f`, padding 10px, radius 4px; icon white
   (logged-out) / `#FAE287` (logged-in), using the new user-profile glyph.
4. **Homepage i18n** — `page.tsx` uses `getHomeMessages()`; thread locale through header
   nav/account, hero, awards, kudos, root-further, footer, FAB. Add `rootFurther` copy to
   `types/i18n.ts` + `locales/{vi,en}/home.json`.
5. **Verify** — tsc + lint + build; tester + reviewer; delivery.

## Key files
components/: site-header, site-footer, site-nav (new), icons, language-selector
app/(home)/: page, components/{account-menu,awards-section,award-card,kudos-section,hero-section,root-further-content}
locales/{vi,en}/home.json · types/i18n.ts · all asset consumers under app/login, app/prelaunch
