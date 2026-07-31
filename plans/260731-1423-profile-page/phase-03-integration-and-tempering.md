# Phase 03 — Integration, tests, review

Owner: orchestrator + `tester` + `reviewer` · Depends on phases 01 + 02 · Status: Complete

## Context links
- [plan.md](./plan.md) · [clarifications.md](./clarifications.md)
- [phase-01-profile-ui.md](./phase-01-profile-ui.md) · [phase-02-profile-read-model.md](./phase-02-profile-read-model.md)
- Precedent for the shell: `app/kudos/kudos-board.tsx` + `app/kudos/use-board-interactions.ts`
- MoMorph refs: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/3FoIx6ALVb

## Overview
Priority: high · Status: Complete

Join Track A's components to Track B's data, replace the `ComingSoon` stub, and temper the
result. This phase owns every file that touches both sides.

## Requirements

- `/profile` renders the viewer: hero, badge row, stats card, KUDOS section with both
  directions, Received first.
- `/profile?id={other}` renders that Sunner: hero, badge row (neutral heading), **write bar
  in place of the stats card**, KUDOS section with **Received only**.
- `/profile?id={self}` canonicalizes to the self view.
- `?id` that is malformed or unknown → 404 via `notFound()`.
- Signed out → `/login` (already true via `proxy.ts`; the page keeps its own re-check as
  defense in depth, as the stub does today).
- The write bar opens the Viết Kudo modal with the viewed Sunner pre-selected.
- Hearts, hashtag clicks, copy-link and the image lightbox behave as on `/kudos`.

## Related code files

**Create**
- `app/profile/profile-screen.tsx` — client shell: direction state, feed pages, modal wiring
- `app/profile/use-profile-interactions.ts` — hearts / copy-link / image-open / write-click
- `app/profile/profile-page.test.tsx`
- `app/profile/components/*.test.tsx` (per component Track A delivered)
- `utils/profile/profile-feed.test.ts`, `utils/profile/profile-badges.test.ts`
- `utils/profile-locale-parity.test.ts`

**Modify**
- `app/profile/page.tsx` — replace `ComingSoon`; `searchParams` is a **Promise**, await it
- `app/kudos/use-board-interactions.ts` — only if the `?id` link needs adjusting (it already
  matches the contract, so expect no change)

## Implementation steps

1. **`app/profile/page.tsx`** — server component. `await searchParams`, re-check the session,
   resolve the target via `profile-target.ts`, `notFound()` on a miss, load the view plus the
   first Received page, load `getProfileMessages()`, hand it all to `ProfileScreen`.
2. **`ProfileScreen`** (client) — holds the direction, seeds state from the server's first
   page, and re-fetches on change through a server action. Renders `ProfileStatsCard` when
   `stats !== null`, `ProfileWriteBar` otherwise — one branch, driven by data, so the
   self/other distinction never gets re-derived in three places.
3. **Dropdown** — `BoardFilterDropdown` with the direction options. Other profiles get a
   single-option list (Received); confirm the component renders sensibly with one option and
   simplify to a static label if it does not.
4. **Interactions** — lift the board's handlers; heart toggling reuses the existing server
   action untouched (the server already refuses self-hearts and signed-out callers).
5. **Empty states** — a Sunner with no Kudos in the chosen direction shows the locale's empty
   copy, not a bare feed.
6. **Author the test cases.** The frame carries **none**, so write them and upload with
   `mcp__momorph__upload_test_cases` for `3FoIx6ALVb`, covering at minimum: self vs other
   view, Sent hidden on other profiles, `?id` self canonicalization, unknown `?id` → 404,
   pre-filled recipient, 6 grey badges, Secret Box disabled, both empty states.
7. **Gates** — `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build`.
8. **Visual check** — Playwright against `/profile` and `/profile?id=…` at desktop width,
   compared to [evidence/profile-design.png](./evidence/profile-design.png).
9. **Review** — hand to `reviewer`; then update `docs/project-changelog.md` and
   `docs/system-architecture.md` (new view + new route).

## Todo list

- [x] `app/profile/page.tsx` rewritten, `searchParams` awaited
- [x] `ProfileScreen` + `use-profile-interactions.ts`
- [x] Self view matches the design
- [x] Other-Sunner view: write bar replaces stats, Received only
- [x] `?id` canonicalization + 404 path
- [x] Pre-filled recipient verified end to end
- [x] Unit + component tests green
- [x] Test cases authored and uploaded to `3FoIx6ALVb`
- [x] tsc · lint · test · build all clean
- [x] Two-session manual check that Sent never crosses users
- [x] `reviewer` pass, 0 critical/high
- [x] Docs updated

## Success criteria

- Every requirement above demonstrated, not asserted.
- No failing test waved through, no mocked data standing in for a real query.
- `/kudos` behaviour unchanged — the shared components and the kudo modal keep their
  existing contracts (`presetRecipient` defaults to `null`).

## Risk assessment

| Risk | Mitigation |
|------|-----------|
| Extending `KudoModalContainer` regresses the board/homepage compose flow | `presetRecipient` optional; run the existing `kudo-modal*.test.tsx` unchanged |
| `BoardFilterDropdown` looks wrong with one option | Step 3 checks it and falls back to a static label |
| Self/other branching leaks into several components | One branch in `ProfileScreen`, keyed on `stats === null` |
| Keyvisual asset missing → hero falls back to the wrong artwork | Track A must download `mms_3_Keyvisual`; phase 03 verifies visually |

## Security considerations

- Re-verify the migration's grants before merge: `anon` revoked, `authenticated` select only.
- Confirm by hand that `own_sent_kudos_feed` is caller-scoped with two live sessions — the
  one check no unit test can stand in for.
- No new write surface: the page stays read-only apart from the pre-existing heart action.

## Next steps
`/tkm:write-journal`, then ship via `/tkm:ship`.
