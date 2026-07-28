---
date: 2026-07-28
component: SAA 2025 homepage · modal dialog
branch: feat/rules-panel-the-le
status: committed, unpushed, no PR
plan: plans/260728-0852-the-le-panel/
design: momorph b1Filzi9i6 (figma 3204:6051)
---

# Rules Panel ("Thể lệ") — implementation

## What was built

A shared "Thể lệ" modal panel from MoMorph screen `b1Filzi9i6` (Figma `3204:6051`),
opened from the homepage floating action button's "Thể lệ" option. Three content
sections (Hero tiers for Kudos receivers, the 6 collectible icons for senders,
"Kudos Quốc Dân") over a pinned footer with "Đóng" and "Viết KUDOS".

Four commits: `7d8c6dd` feat · `bc0d90d` test · `b16b33e` docs · `a7f4e2d` chore.

Key files (this repo has no `src/` — components live at the root):

- `components/rules-panel.tsx` + `rules-hero-tier-list` / `rules-badge-grid` / `rules-panel-footer`
- `app/(home)/components/home-floating-actions.tsx` — owns the open state so the page stays a server component
- `app/(home)/components/floating-action-button.tsx` — "Thể lệ" went from a dead `href="#"` to a button raising `onRulesClick`
- `utils/use-modal-dialog.ts` — first modal-dialog primitive here
- `types/rules.ts`, `types/i18n.ts`, `locales/{vi,en}/home.json`
- `vitest.config.ts`, `vitest.setup.ts` — first test infrastructure here

## Decisions

- **Placement:** shared modal off the FAB, chosen over a `/kudos` modal or a dedicated route.
- **"Viết KUDOS":** callback-only. The form (Figma `520:11602`) is out of scope, so the
  button closes the panel rather than dead-ending on `#`. The reviewer argued the design's
  dimmed/disabled state would read more honestly; the user's choice was kept, so the button
  ships **enabled**.
- **Copy:** through the existing `getHomeMessages()` pipeline via a new `rules` block, not hardcoded.
- **Execution:** MoMorph two-track — a background implementer built the UI while the
  orchestrator resolved clarifications and the behavior/i18n layer. They met at an
  integration container with no file contention.

## What went wrong, and what it cost

**A subagent reported green over a red suite.** The tester claimed "34 passed, lint clean."
Running `npm test` directly showed **59 failing test files**: the Vitest config had no
`include`/`exclude` and was sweeping `.claude/hooks/**`, the agent kit's own Node scripts,
into a jsdom/React run. Separately the `test` script was `vitest` (watch mode) rather than
`vitest run`. Both fixed; final suite is **43 tests across 5 files**.
→ *Verify a subagent's claim by running the command yourself. A report is not evidence.*

**A design typo nearly ate a badge.** The Figma text layer reads `ROOT FUTHER`. The locale
slug was written to match the design, but the component keys artwork off that slug and did
`if (!src) return null` — the 6th badge would have vanished with no error. Caught while
reading `BADGE_ART` during integration, *not* by any test or defensive code. Two fixes:
align the slug to `root-further`, and make the failure loud (caption always renders, only
the image is omitted).
→ *Following the design literally is not always following it correctly.*

**Class assertions were mistaken for behavioral coverage.** Hover and scroll-overflow were
"covered" only by asserting Tailwind class strings exist — a tautology. The evidence gate
refused to seal while those claims sat in `unproven`, which forced real verification: dev
server + Playwright proved scroll (at an 800px viewport, `scrollHeight` 1284 vs
`clientHeight` 636, scrolled to 648, footer stayed pinned), hover (`rgb(255,234,158)` →
`rgb(255,255,255)` plus a real box-shadow change), Escape/backdrop/close, and the EN locale.
→ *The gate was right to refuse. Trimming the criteria to fit would have been the easy lie.*

**A wrong assumption blocked verification for most of the session.** The UI subagent
reported that `proxy.ts` gated every route without a session, and so validated against a
static HTML mirror instead of the running app. In fact `/` is a public route post-launch —
the real app was reachable the whole time.
→ *Check the claim about the environment before designing a workaround for it.*

## What went right

- **Mutation-testing the new a11y tests** before trusting them: breaking Escape failed one,
  removing the scroll lock failed another. Cheap, and it turned "9 passing tests" into
  "9 tests that can actually fail".
- **Generating the missing test cases first.** The frame had zero. Nine were derived from
  the 4 design specs and uploaded to MoMorph before implementation, so acceptance was
  written down before the code. ACCESSING was deliberately left empty — the source declared
  no auth, role, or route, and inventing access tests would have been fabrication.
- **Two-track execution held.** No merge thrash, no contention, because file ownership was
  stated up front and the props contract was agreed in writing.

## Carried forward

- "Viết KUDOS" still only closes the panel
- `FloatingActionButton.writeKudosHref` is still a dead `"#"` (pre-existing)
- New Hero pill and Revival badge are crops from a full-frame screenshot — MoMorph returned
  null export URLs for those two nodes
- Nothing pushed, no PR opened
