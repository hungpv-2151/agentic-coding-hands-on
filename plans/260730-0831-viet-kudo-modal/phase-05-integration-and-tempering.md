# Phase 05 — Integration and tempering

## Context links
- Plan overview: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Depends on: Phases 01–04
- Entry point to wire: `app/(home)/components/home-floating-actions.tsx:38`
- Test precedent: `components/rules-panel-a11y.test.tsx`, `app/(home)/components/home-floating-actions.test.tsx`

## Overview

**Priority:** High · **Status:** ✅ Complete (2026-07-30) · **Owner:** orchestrator + `tester` + `reviewer`

Join the two tracks: replace Track A's mock data with real Server Actions, wire both
entry points, and temper the result against the 57 test cases.

## Key insights

- The Rules panel's `onWriteKudos` prop already exists and currently just closes the
  panel. Wiring it is a one-line change plus state — the seam was left deliberately.
- The homepage is a **public** route but writing a Kudo requires a session. The trigger
  is visible to everyone, so an unauthenticated click must route to `/login`, not open a
  modal that will fail on submit (test ID-1).
- Opening the Rules panel then the Kudo modal stacks two dialogs. Close the panel as the
  modal opens rather than nesting focus traps — `useModalDialog` restores focus on unmount
  and two live instances would fight over it.

## Requirements

**Functional**
- Rules panel "Viết Kudo" → closes the panel, opens the modal.
- A dedicated Kudo action on the FAB → opens the modal directly.
- Signed-out user activating either → redirected to `/login`.
- Submit shows a loading state, then closes on success (ID-46); failure keeps the modal
  open with field errors intact (ID-50 … ID-56).
- Cancel discards everything without saving (ID-45).

**Non-functional**
- The existing 169 tests stay green.
- No a11y regression: the modal keeps `role="dialog"`, `aria-modal`, and a labelled title.

## Related code files

**Modify**
- `app/(home)/components/home-floating-actions.tsx` — own the modal's open state; wire
  `onWriteKudos`; add the direct FAB action; read the session to decide open-vs-redirect.
- `app/(home)/components/floating-action-button.tsx` — the new Kudo action + its label.
- `types/fab.ts` — extend `FloatingActionButtonLabels`.
- `app/(home)/page.tsx` — pass the kudos message bundle and session flag down.
- `locales/{vi,en}/home.json` — the new FAB label.

**Create**
- `app/(home)/components/kudo-modal/kudo-modal-container.tsx` — the stateful wrapper:
  form state, debounced recipient search, hashtag/image handlers, submit orchestration.
- `app/(home)/components/kudo-modal/kudo-modal.test.tsx`
- `app/(home)/components/kudo-modal/kudo-modal-a11y.test.tsx`
- `utils/kudos/validate-kudo-input.test.ts`
- `utils/kudos/sanitize-kudo-html.test.ts`

## Implementation steps

1. Read Track A's reported prop interface; reconcile any drift against `types/kudos.ts`.
2. Build `kudo-modal-container.tsx` holding all form state and passing it into the
   presentational `KudoModal`. Debounce recipient search ~250 ms.
3. Wire image handling: `accept="image/jpeg,image/png"`, client-side type/size check,
   `URL.createObjectURL` previews, cap at 5, hide "+ Image" at 5 and restore it on
   removal (ID-19, ID-20, ID-38, ID-40) — and `revokeObjectURL` on removal/unmount.
4. Wire hashtags: catalog dropdown + free-text creation, chips with remove, hide the add
   button at 5, and surface "Tối đa 5 hashtag" if a 6th arrives (ID-16, ID-17, ID-53).
5. Wire the anonymous toggle to reveal/hide the anonymous-name field (ID-43, ID-44).
6. Disable "Gửi" until recipient, title, body and ≥1 hashtag are all present (ID-48, ID-49);
   on click, validate → submit → loading → close on success.
7. Wire both entry points in `home-floating-actions.tsx`, closing the Rules panel as the
   modal opens. Gate on session: signed out → `/login`.
8. Hand to `tester`: unit tests for validation and sanitization; RTL tests for the modal's
   interaction matrix; an a11y test mirroring `rules-panel-a11y.test.tsx`.
9. Fix everything `tester` reports; re-run until green. **Do not wave through failures.**
10. Hand to `reviewer`. Address correctness and security findings before closing.
11. Update `docs/system-architecture.md` (data layer, Server Action boundary, new deps)
    and `docs/project-changelog.md`. Add `docs/features/kudos.md`.

## Todo list

- [x] `kudo-modal-container.tsx` with full form state
- [x] Recipient search debounced and wired
- [x] Hashtag add/remove + 5-cap
- [x] Image add/remove + 5-cap + object-URL cleanup
- [x] Anonymous toggle + name field
- [x] Submit: disabled state, loading, success close, error retention
- [x] Both entry points wired: Rules panel AND direct FAB action + signed-out redirect to `/login`
- [x] Unit + RTL + a11y tests green (366 tests, 19 files, all passing)
- [x] `npm run lint` and `npm test` clean
- [x] `reviewer` findings addressed (4 issues fixed; 3 preventive checks verified)
- [x] Docs updated: `system-architecture.md`, `project-changelog.md`, `features/kudos.md`

## Success criteria

- Every applicable test case from the 57 either passes or is explicitly recorded in
  `clarifications.md` as superseded, with the reason.
- `npm test` green — the 169 existing tests plus the new ones.
- `npm run lint` clean.
- A Kudo submitted through the UI lands in Supabase with hashtags, images and mentions,
  verified by querying `kudos_feed` — not by trusting the UI's success state.
- An anonymous Kudo does not expose its sender through the API.

## Risk assessment

| Risk | Mitigation |
|------|-----------|
| Track A's prop contract drifts from `types/kudos.ts` | Step 1 reconciles before any wiring; `types/kudos.ts` wins. |
| Two stacked dialogs fight over focus restore | Close the Rules panel as the modal opens; a11y test asserts it. |
| Object URLs leak memory | `revokeObjectURL` on removal and unmount; asserted in tests. |
| Signed-out user hits a modal that cannot submit | Session-gated trigger redirects to `/login` (ID-1). |
| Test-case count makes "all green" hard to verify | Track the 57 explicitly; record superseded ones with reasons. |

## Security considerations

- Re-confirm the anonymity guarantee end to end after wiring, by querying as a second user.
- Confirm no Supabase error text reaches the browser.
- Confirm the signed-out path cannot reach `submitKudo` at all.

## Next steps

- Run `/tkm:write-journal` to record the session.
- Follow-ups for later plans: the `/kudos` page, Live Board, View Kudo, recipient
  notifications, and the moderation/spam flow (frame `JYHZJyOwT-`).
