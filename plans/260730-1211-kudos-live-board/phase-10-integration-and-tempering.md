# Phase 10 — Integration + tempering

Owner: orchestrator + `tester` + `reviewer` · depends on every prior phase

## Context Links
- Plan: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Every phase 01-09 file · Design: [evidence/live-board-design.png](./evidence/live-board-design.png)
- Prior art: `app/awards/page.tsx`, `app/(home)/components/home-floating-actions.tsx`,
  `app/awards/awards-page.test.tsx`, `vitest.setup.ts`

## Overview
**Priority:** Critical — this is where the two tracks meet and where anonymity gets its
final audit. **Status:** not started.
Assemble Track A's presentational components on Track B's readers, replace every mock with
real data, and prove the whole thing holds.

## Key Insights
1. Track A built against `types/kudos-board.ts` with mock data. Integration is **prop
   wiring, not rewriting** — if a component needs reshaping to fit, the contract was wrong
   and the fix belongs in the contract, applied once.
2. `app/kudos/page.tsx` is a Server Component; only the filter state, carousel, Spotlight,
   heart buttons and realtime are client. Mirror the split `/awards` uses: a thin client
   shell (`kudos-board.tsx`) holding filter state, with server-fetched data passed in.
3. Filters change server data, so a filter change must re-fetch — not filter an
   already-rendered array client-side, which would silently disagree with the "top 5 by
   hearts" ordering.
4. The write bar reuses `KudoModalContainer` **unchanged**, including its signed-out
   redirect-to-login behaviour. Copy the pattern in `home-floating-actions.tsx`; do not
   fork the modal.
5. The existing suite is 366 tests across 19 files, all green. Adding to it is the bar;
   a regression anywhere in it blocks this phase.

## Requirements
**Functional**
- `/kudos` renders hero, highlights, spotlight, feed and sidebar from live data.
- Filter selection (dropdown **or** a hashtag chip on any card) re-filters both sections
  and resets the carousel to page 1.
- Infinite scroll loads further feed pages.
- Heart toggles persist and update live; Copy Link copies and toasts.
- Write bar opens the existing modal; signed out it routes to `/login`.
- Card, "Xem chi tiết" and Spotlight nodes navigate to `/kudos/[id]` (stub).
- Signed out: everything reads, nothing writes, sidebar stats show `—`.

**Non-functional**
- `npm run lint` clean; `npm test` fully green including the pre-existing 366.
- Every code file under 200 lines (`.claude/rules/development-rules.md`).
- Keyboard reachable and screen-reader sane, matching the a11y depth of
  `kudo-modal-a11y.test.tsx` and `rules-panel-a11y.test.tsx`.

## Related Code Files
**Create** — `app/kudos/kudos-board.tsx` (client shell: filter state + realtime),
`app/kudos/[id]/page.tsx` (`ComingSoon` stub),
tests: `app/kudos/kudos-board.test.tsx`, `app/kudos/components/*.test.tsx`,
`app/kudos/kudos-board-a11y.test.tsx`, `evidence/verify-anon-read-masking.sql`
**Modify** — `app/kudos/page.tsx` (stub → real page), `docs/features/kudos.md`,
`docs/system-architecture.md`, `docs/project-changelog.md`

## Implementation Steps
1. Replace `app/kudos/page.tsx`: guarded `getUser()` (the `/awards` try/catch pattern —
   a public route must not 500 when auth is unreachable), `getKudosBoardMessages()`,
   then the phase 07 readers in parallel via `Promise.all`. Chrome from
   `SiteHeader`/`SiteFooter` with the same nav links `/awards` uses.
2. Build `app/kudos/kudos-board.tsx`: `"use client"`, owns `{ hashtag, department }` and the
   realtime hook, renders Track A's sections. A filter change updates the URL search params
   and lets the Server Component re-fetch — one source of truth for filter state, and
   shareable URLs for free.
3. Wire the write bar to `KudoModalContainer` exactly as `home-floating-actions.tsx` does,
   including the signed-out `/login` redirect. Mount at most one dialog at a time.
4. Wire infinite scroll: `IntersectionObserver` sentinel → next cursor → append.
   Guard against double-firing and against appending a page after unmount.
5. Add `app/kudos/[id]/page.tsx` as a `ComingSoon` stub so every link resolves.
6. Delete every mock fixture Track A used for development. Grep for them; a leftover mock
   silently shadowing real data is the classic failure here.
7. Hand to `tester`: component tests per section (populated **and** empty), filter
   interaction, infinite scroll, heart refusals, signed-out rendering, a11y sweeps, plus
   the two SQL evidence scripts against a fresh `db reset`.
8. Fix every failure by the tester's recommendations and re-run until green. **Do not
   wave through a failing test.**
9. Hand to `reviewer`. Settle correctness findings before closing; log file-size or
   tech-debt observations for later.
10. Update `docs/features/kudos.md`, `docs/system-architecture.md` (the new tables, the
    masked-broadcast decision, the public-read grants) and `docs/project-changelog.md`.

## Todo List
- [ ] `app/kudos/page.tsx` real page with guarded auth + parallel reads
- [ ] `kudos-board.tsx` client shell, filters in URL search params
- [ ] Write bar → existing `KudoModalContainer`, signed-out redirect
- [ ] Infinite scroll with double-fire and unmount guards
- [ ] `/kudos/[id]` stub
- [ ] All Track A mocks deleted (grep to confirm)
- [ ] `tester` pass — sections, filters, scroll, hearts, signed out, a11y
- [ ] `evidence/verify-anon-read-masking.sql` + `verify-heart-clawback.sql` green
- [ ] `npm run lint` clean, `npm test` green including the pre-existing 366
- [ ] Every file under 200 lines
- [ ] `reviewer` pass, correctness findings resolved
- [ ] Docs updated (feature, architecture, changelog)

## Success Criteria
- The board matches the design at 1440px and degrades sensibly narrower.
- Filters, scroll, hearts, copy, write bar and navigation all work signed in.
- Signed out: full read, no writes, stats dashed, heart disabled, profile/detail clicks
  route to `/login` (TC 71b3ef43).
- A second browser's new Kudo appears live, still masked if anonymous.
- Both evidence scripts pass; no join recovers an anonymous sender.
- Lint clean, tests green, no file over 200 lines.

## Risk Assessment
| Risk | Mitigation |
|------|-----------|
| Track A's contract does not fit the real data | Fix `types/kudos-board.ts` once and propagate; never patch per component |
| A leftover mock shadows real data | Explicit grep-and-delete step, called out in the todo list |
| Client-side filtering disagrees with server "top 5 by hearts" | Filters live in URL params; the server re-fetches |
| Realtime + infinite scroll fight over the same list | Realtime prepends, scroll appends; dedupe by id in the reducer |
| The 366 existing tests regress via the shared `HERO_ART` extraction | Run the full suite, not just the new files |
| A 200-line ceiling breached by the feed card | Split into `kudo-post-card` / `kudo-post-person` / `kudo-image-gallery` as phase 04 already plans |

## Security Considerations
- **This is the last gate before an anonymity bug ships.** The `reviewer` pass must
  explicitly check: no component renders `senderId` for an anonymous Kudo; no client module
  imports the admin client; the broadcast payload is id-only; `anon` grants cover exactly
  the surfaces phase 06 intended and no more.
- Confirm `SUPABASE_SECRET_KEY` never reaches a client bundle — `server-only` should make
  that impossible, so verify the build actually fails if it is imported wrongly.
- Signed-out visitors must not trigger any write path, including an optimistic heart.

## Next Steps
Ship: `/tkm:ship`. Then the deferred work in its own plans — Kudo detail (`QJd9jB9PDt`),
Secret Box + prizes, and the second sidebar leaderboard.
