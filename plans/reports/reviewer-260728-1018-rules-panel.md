# Review: "Thể lệ" (Rules) Panel

Scope: rules-panel.tsx, rules-hero-tier-list.tsx, rules-badge-grid.tsx, rules-panel-footer.tsx,
home-floating-actions.tsx, types/rules.ts, icons.tsx additions, floating-action-button.tsx,
page.tsx, types/i18n.ts, locales/{vi,en}/home.json, new PNG assets.

`npx tsc --noEmit`: clean. `npm run lint`: fails, but only on files owned by the concurrent
tester agent (`*.test.tsx`, `vitest.setup.ts`) — none of the reviewed implementation files
have lint errors.

## Critical
None.

## Major

1. **No accessibility semantics on the modal drawer** — `components/rules-panel.tsx:90-95`.
   The outer div has no `role="dialog"`/`aria-modal="true"`/`aria-labelledby` pointing at the
   `<h2>` title. There is no focus trap and no auto-focus on open, no `Escape`-key handler, and
   no body-scroll lock (`document.body.style.overflow`). Failure scenario: a keyboard or
   screen-reader user opens the panel, Tab continues into the page content sitting *underneath*
   the fixed overlay (header nav links, hero countdown, etc. are still in the tab order and not
   `aria-hidden`), and there is no keyboard-only way to close it besides tabbing all the way to
   the "Đóng" button. This is the first modal in the codebase (grepped for `role="dialog"`,
   `aria-modal`, `Dialog`/`Modal` — none exist), so there's no existing convention being
   followed; this is a genuine gap worth fixing before this becomes the template for future
   modals.

2. **`RulesBadgeGrid` silently drops the entire badge tile (icon + name) on a slug/art
   mismatch** — `components/rules-badge-grid.tsx:44-45`: `if (!src) return null` returns null
   for the whole tile, not just the image. Contrast with `RulesHeroTierList` (line 37, `{art &&
   (<Image .../>)}`), which only drops the icon and still renders the text — a much softer
   failure. Failure scenario: a future locale edit (translator/content update) introduces a
   badge slug not in `BADGE_ART`, and that badge silently vanishes from a `justify-between` row
   of 3, visibly misaligning the remaining two badges, with zero build-time or runtime signal.
   I verified current `vi`/`en` slugs match `BADGE_ART`/`HERO_ART` exactly (no `root-futher`
   regression, both locales identical), so this is not live today — but the failure mode itself
   is a real landmine given content lives in hand-edited JSON. Recommend at minimum a
   `console.warn` in dev when `!src`, and ideally match the softer `RulesHeroTierList` pattern
   (render the name even without art) so a bad slug degrades gracefully instead of vanishing.

## Minor

3. **`onWriteKudos` closes the panel with no visible feedback** —
   `app/(home)/components/home-floating-actions.tsx:36` and `rules-panel-footer.tsx:39-47`. Per
   clarifications, the KUDOS form is out of scope and the button is callback-only — accepted.
   But the wired callback (`() => setRulesOpen(false)`) makes clicking "Viết KUDOS" silently
   close the whole panel with no other effect. Against TC_THELE_FUN_004 ("Viết KUDOS" should
   open the KUDOS modal), a user clicking it today sees the panel disappear and nothing else —
   easily read as "the button did nothing" or "it broke." `writeKudosDisabled` defaults to
   `false` and `HomeFloatingActions` never sets it `true`, even though the design already has a
   defined disabled/dimmed state for footer buttons (TC_THELE_GUI_003). Given the form isn't
   built yet, disabling the button (dimmed, per the existing disabled styling) would communicate
   "not yet available" more honestly than a silent close. Low cost, easy to flip once ready.

4. **Duplicate icon implementations** — `components/icons.tsx:56-79` (`IconClose`, `IconPen`)
   duplicate the exact same SVG path data as the local `CloseIcon`/`PenIcon` in
   `app/(home)/components/floating-action-button.tsx:19-41` (comments even say "mirrors...local
   CloseIcon/PenIcon" rather than consolidating). This is a DRY violation the dev-rules call out
   explicitly. Not fixed here because the two aren't drop-in identical: the local versions hard-code
   `aria-hidden="true"` and fixed `width/height=24`, while the shared ones take `SVGProps` and
   need the caller to pass `aria-hidden` explicitly (the two current call sites in
   `rules-panel-footer.tsx:34,45` don't pass it). Recommend a follow-up to point
   `floating-action-button.tsx` at the shared icons and default `aria-hidden="true"` in
   `icons.tsx`, rather than leaving two copies to drift.

5. **Backdrop-click-to-close is not in the MoMorph spec** — `components/rules-panel.tsx:90`
   (`onClick={onClose}` on the backdrop div). None of the 9 test cases mention it; only
   "Đóng" and disabled-button rejection are specified. I judge this as an acceptable, common
   modal convention to add rather than invented scope-creep — it doesn't conflict with any
   listed test case and the inner panel correctly calls `stopPropagation` (line 93) so it
   doesn't fire spuriously. Flagging only so it's a conscious, not accidental, deviation from
   spec.

6. **`writeKudosHref` on `<GoldActionLink>` is still a dead `"#"` link** —
   `app/(home)/components/floating-action-button.tsx:16,121,132`. Confirmed unchanged from
   before this diff. Out of scope for this task (KUDOS form doesn't exist yet) and consistent
   with clarifications, but worth flagging since it's now the *only* remaining dead link after
   "Thể lệ" was converted to a real button — an easy thing to forget to wire up later.

## Nit

7. Icons used purely decoratively next to visible text labels
   (`rules-panel-footer.tsx:34,45`: `<IconClose>`, `<IconPen>`) don't set `aria-hidden="true"`,
   unlike the local icons they mirror in `floating-action-button.tsx` which do. Cosmetic for
   screen readers but cheap to add.

## i18n / locale-parity check (explicit ask)

- `vi`/`en` `rules` blocks: identical key structure, both have `tiers` length 4 and `badges`
  length 6, in the same order.
- Slugs verified against `HERO_ART` (`rules-hero-tier-list.tsx:11-15`) and `BADGE_ART`
  (`rules-badge-grid.tsx:16-22`): `new-hero`/`rising-hero`/`super-hero`/`legend-hero` and
  `revival`/`touch-of-light`/`stay-gold`/`flow-to-horizon`/`beyond-the-boundary`/`root-further`
  — all present in both locales and both art maps. No `root-futher`-style typo remains in either
  file. Confirmed via direct JSON parse, not just `grep`.
- EN copy is genuinely translated (not a Vietnamese copy under English keys) — spot-checked
  full `en.rules` block.

## Positive observations

- Clean split into `rules-panel.tsx` (orchestration) / `rules-hero-tier-list.tsx` /
  `rules-badge-grid.tsx` / `rules-panel-footer.tsx` — each under 200 lines, single
  responsibility, matches the file-size rule.
- `RulesPanel` is correctly fully controlled/presentational (no internal open state, no portal
  logic) — `HomeFloatingActions` owns visibility cleanly, matches the "shared modal" decision in
  clarifications.
- `mm:<nodeId>` markers and JSDoc referencing the Figma node are present and consistent with
  existing repo idiom.
- Theme tokens (`bg-ink`, `text-gold`, `bg-surface-dropdown`, `border-bronze`) and
  `montserrat.className` used correctly, matching existing conventions.
- Disabled-button styling (`disabled:pointer-events-none disabled:opacity-40`) correctly blocks
  both pointer and visual affordance — satisfies TC_THELE_GUI_003 / TC_THELE_FUN_005.

## What I changed

Nothing — no source edits made. All findings above are reported for the implementer/owner to
address; none met the bar of an unambiguous, side-effect-free one-line fix given the
accessibility and disabled-state findings require a product decision (e.g., whether to disable
"Viết KUDOS" now) rather than a mechanical fix.

## Score

7/10 — functionally correct against the settled scope (locale parity solid, tsc/lint clean on
reviewed files, component boundaries good), but the missing modal accessibility semantics
(Major #1) and the silent-failure badge rendering (Major #2) should be addressed before this
ships as the template for future panels.

## Unresolved questions

- Should "Viết KUDOS" be rendered disabled by default until the KUDOS form exists, rather than
  silently closing the panel on click? (finding #3)
- Is a follow-up ticket wanted for modal a11y (focus trap, Escape, `aria-modal`) now, or is this
  being deferred deliberately given no other modal exists yet to set the pattern?
