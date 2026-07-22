# Phase 02 — Track A: Account Menu (Profile icon + dropdown)

**Track:** A (UI) · **Priority:** High · **Status:** Not started · **Parallel-safe:** no blocks to/from Track B.

## MoMorph refs
- Profile dropdown: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/z4sCl3_Qtk
- Clarifications: ./clarifications.md

## Goal
Code the header account control from Figma using `momorph-implement-design`: a Profile icon button
that opens a dropdown with **Profile** and **Logout** items. Presentational only (props + callbacks).

## Owns (files)
- `app/(home)/components/account-menu.tsx` (client — open/close state, outside-click + Esc close, keyboard nav per test cases ID-30..35)

## States (from clarifications)
- **Unauthenticated:** icon in default color; whole control acts as a link → `/login` (no dropdown).
- **Authenticated:** icon tinted gold `#FAE287`; click toggles dropdown (Profile / Logout).
- Behavior driven by props: `isAuthenticated`, `onLogout` callback, `profileHref`, `loginHref`, `labels`.

## Out of scope
Real auth check + logout action wiring (Phase 05), notification bell (lives in Phase 01 header shell; presentational), admin menu item (explicitly out of scope).

## Integration contract (consumed in Phase 05)
- `<AccountMenu isAuthenticated onLogout profileHref="/profile" loginHref="/login" labels={t.account} />`
- `onLogout` bound to the existing `logout` server action; `isAuthenticated` from server-side `getUser()`.
