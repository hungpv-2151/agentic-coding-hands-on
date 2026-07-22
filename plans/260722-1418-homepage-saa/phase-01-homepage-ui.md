# Phase 01 — Track A: Homepage Sections UI

**Track:** A (UI) · **Priority:** High · **Status:** Not started · **Parallel-safe:** no blocks to/from Track B.

## MoMorph refs
- Homepage: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/i87tDx10uM
- Clarifications: ./clarifications.md

## Goal
Code the pixel-faithful `/` homepage from Figma using `momorph-implement-design`. Download real
assets from the design (hero root artwork, award-card graphics, KUDOS logo, icons). All components
**presentational** (props + callbacks, NO Supabase imports).

## Owns (files)
- `app/(home)/page.tsx` — server shell that assembles sections (accepts locale strings + auth flag props)
- `app/(home)/components/`: `site-header.tsx` (logo, nav links, controls slot for bell/lang/account),
  `hero-section.tsx` (ROOT FURTHER, "Coming soon", countdown slot, event info, CTAs ABOUT AWARDS/ABOUT KUDOS),
  `root-further-content.tsx`, `awards-section.tsx` + `award-card.tsx` (6 cards, grid 3-col desktop / 2-col tablet-mobile),
  `kudos-section.tsx`, `site-footer.tsx`
- `public/home/` assets

## Out of scope
Countdown logic (slot filled by Phase 04's `hero-countdown.tsx`), account dropdown (Phase 02),
FAB (Phase 03), auth/i18n wiring (Phase 05), real nav destinations (stubs).

## Integration contract (consumed in Phase 05)
- `page.tsx` accepts: `t` (home dictionary strings), `isAuthenticated: boolean`, and renders slots for
  `<HeroCountdown/>`, `<AccountMenu/>`, `<FloatingActionButton/>`.
- Nav links + card links + CTA buttons take `href` props (wired to stub routes / anchors in Phase 05).
- Data (award list, event info, copyright) sourced from the home dictionary — no hard-coded VN strings that need i18n.
