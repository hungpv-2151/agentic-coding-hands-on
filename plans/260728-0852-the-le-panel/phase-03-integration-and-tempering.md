# Phase 03 — Integration + tempering

## Context Links

- [plan.md](./plan.md) · [phase-01](./phase-01-rules-panel-ui.md) · [phase-02](./phase-02-fab-trigger-and-i18n.md)
- Acceptance behavior: 9 test cases on frame `b1Filzi9i6`
  (`.momorph/testcases/b1Filzi9i6-Thể lệ UPDATE.csv`)

## Overview

- **Priority:** High
- **Status:** Complete
- Join the presentational panel to the FAB trigger and the i18n bundle, then
  temper and inspect.

**Delivered:**
- `app/(home)/components/home-floating-actions.tsx` — state container, owns panel open/close, wires `t.rules` at call site
- `app/(home)/page.tsx` updated to render the container instead of bare FAB
- Post-review hardening: `utils/use-modal-dialog.ts` with accessibility fixes (role, aria-modal, Escape-to-close, focus trap)
- `rules-badge-grid.tsx` fix: caption always renders, images use `alt=""` with visible adjacent text
- Testing infrastructure: `vitest.config.ts`, `vitest.setup.ts`, npm `test` script (non-watch)
- 43 tests across 5 files (all passing): unit tests, a11y contract tests, mutation-verified
- 9 test cases uploaded to MoMorph frame `b1Filzi9i6`

## Related Code Files

Create:
- `app/(home)/components/home-floating-actions.tsx` — `"use client"` container
  owning the panel's open state; renders `<FloatingActionButton>` + `<RulesPanel>`

Modify:
- `app/(home)/page.tsx` — render the container instead of the bare FAB, pass
  `t.fab` and `t.rules`

## Implementation Steps

1. Read Track A's reported props interface; reconcile names against
   `RulesPanelContent` in `types/rules.ts`.
2. Write the container: `const [rulesOpen, setRulesOpen] = useState(false)`.
   `onRulesClick` opens, `onClose` closes, `onWriteKudos` closes for now
   (the KUDOS form is out of scope — no dead-end navigation).
3. Replace Track A's hardcoded Figma defaults with `t.rules` at the call site.
4. `npx tsc --noEmit` + `npm run lint`.
5. `tester` agent — cover the 9 MoMorph test cases.
6. `reviewer` agent.

## Todo List

- [x] Reconcile props contract (completed early in integration)
- [x] Write `home-floating-actions.tsx`
- [x] Wire `t.rules` in `app/(home)/page.tsx`
- [x] tsc + lint clean (`npx tsc --noEmit` exit 0, `npm run lint` exit 0)
- [x] `tester` — all green (43/43 tests passing). Note: the tester's own report
      claimed green while `npm test` was in fact red — the Vitest config had no
      `include`/`exclude` and swept `.claude/hooks/**` (59 failing files), and
      `test` ran in watch mode. Both fixed by the orchestrator, then re-verified.
- [x] `reviewer` — returned DONE_WITH_CONCERNS, 7/10; both Major findings fixed
      (dialog a11y, badge silent-drop) plus the DRY and aria-hidden minors

## Success Criteria

Every uploaded test case passes: panel opens from the FAB, renders 6 badges and
both footer buttons, scrolls on overflow, "Đóng" closes and restores the page,
"Viết KUDOS" fires its callback, disabled state is dimmed and inert.

## Risk Assessment

- **Props mismatch between tracks** — mitigated by the phase-01 integration
  contract and a reconciliation step before wiring.
- **"Viết KUDOS" dead end** — the form does not exist; the callback closes the
  panel rather than navigating nowhere.

## Security Considerations

None. The panel is static informational content with no auth, input, or
persistence. The source spec declares no access rule for it.

## Known Open Items (Intentionally Out of Scope — Not Blocking)

1. **KUDOS form** (`Viết KUDOS` button, Figma `520:11602`) — button closes the panel only; the form itself does not exist and is tracked as future work.
2. **Badge asset exports** — two badge images (New Hero pill, Revival badge) were cropped from the full-frame screenshot because MoMorph returned null export URLs for those node IDs; fallback caption text renders instead.
3. **Hover styling** — class-level assertions only; jsdom cannot execute CSS hover transitions. Playwright E2E would be needed to validate at the browser level.
4. **Scroll-overflow behavior** — class-level assertions only; jsdom does not run layout engines. The Track A implementer reported a screenshot-diff check against a static mirror of the markup, but the real app was never driven in a browser, so `TC_THELE_FUN_001`/`FUN_002` remain unproven at behavior level. Playwright E2E would be needed to close both this and item 3.
