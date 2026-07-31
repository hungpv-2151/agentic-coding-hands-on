# Phase 09 — i18n bundle + route assembly

Track B · owner: orchestrator · depends on phase 08

## Context Links
- Plan: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Prior art: `utils/i18n.ts`, `types/i18n.ts`, `locales/{vi,en}/kudos.json`,
  `utils/kudos-locale-parity.test.ts`, `app/awards/page.tsx` (the page shape to copy),
  `proxy.ts` (`PUBLIC_ROUTES`)

## Overview
**Priority:** Medium. **Status:** not started.
Give the board its bilingual copy and turn `/kudos` from a stub into the real route.

## Key Insights
1. The repo's i18n is a **static bundle pattern**, not a runtime library: a JSON file per
   locale per surface, imported in `utils/i18n.ts`, typed in `types/i18n.ts`, and pinned by
   a parity test. Follow it exactly — do not introduce a translation library.
2. `locales/*/kudos.json` already exists for the **compose modal**. The board is a separate
   surface with far more copy; a new `kudos-board.json` keeps both files legible and avoids
   a merge hazard with the shipped modal bundle.
3. `/kudos` must stay in `proxy.ts`'s `PUBLIC_ROUTES` — the locked decision is a public
   read-only board. Verify it is already listed rather than assuming.
4. Vietnamese is the default and the design's language. The design strings are the VN
   source of truth; English is the translation.
5. `/awards` is the closest page precedent: Server Component, guarded `getUser()`,
   locale bundle threaded into presentational children, `SiteHeader`/`SiteFooter` chrome.

## Requirements
**Functional**
- `locales/{vi,en}/kudos-board.json` covering: hero title + write placeholder, search
  placeholder, both section headers and subtitles, filter labels ("Hashtag", "Phòng ban"),
  carousel pager, "Xem chi tiết", "Copy Link" + its toast, the five sidebar stat labels,
  "Mở Secret Box", both leaderboard headings, the hoa-thị tooltip text (all three tiers),
  and every empty/loading state string ("Hiện tại chưa có Kudos nào.", "Chưa có dữ liệu").
- `KudosBoardMessages` interface + `getKudosBoardMessages()` following the existing shape.
- A parity test asserting both bundles carry identical key sets.
- `/kudos` renders the board; `/kudos/[id]` renders a `ComingSoon` stub.

**Non-functional**
- Dynamic rendering — the board is live and mints time-limited signed URLs, so it must not
  be statically cached.
- Switching language re-renders the whole board through the existing cookie mechanism.

## Related Code Files
**Create** — `locales/vi/kudos-board.json`, `locales/en/kudos-board.json`,
`utils/kudos-board-locale-parity.test.ts`
**Modify** — `utils/i18n.ts` (import + `kudosBoardMessages` + `getKudosBoardMessages`),
`types/i18n.ts` (`KudosBoardMessages`), `proxy.ts` (only if `/kudos` is not already public)
**Phase 10 owns** — `app/kudos/page.tsx`, `app/kudos/[id]/page.tsx`

## Implementation Steps
1. Extract every visible string from the 64 live-board specs and the three dropdown frames
   into `locales/vi/kudos-board.json`, using the design's exact Vietnamese wording —
   including the diacritics and casing ("HIGHLIGHT KUDOS", "Hiện tại chưa có Kudos nào.").
2. Translate to `locales/en/kudos-board.json`, same key order.
3. Add `KudosBoardMessages` to `types/i18n.ts`, mirroring how `KudosMessages` is written.
4. Wire `utils/i18n.ts`: imports, the `Record<Locale, KudosBoardMessages>` map, and the
   `getKudosBoardMessages()` loader — matching the five existing loaders exactly.
5. Write `utils/kudos-board-locale-parity.test.ts` on the model of
   `utils/kudos-locale-parity.test.ts`: recursive key-set equality both directions, so a
   key added to one locale and not the other fails the suite.
6. Confirm `/kudos` is in `PUBLIC_ROUTES`; add it if not, and note the decision in the diff.
7. Declare the route dynamic (`export const dynamic = "force-dynamic"`) and comment *why* —
   live data plus TTL-bounded signed URLs, not a stylistic choice.

## Todo List
- [ ] `locales/vi/kudos-board.json` from the design's exact strings
- [ ] `locales/en/kudos-board.json`, same key order
- [ ] `KudosBoardMessages` in `types/i18n.ts`
- [ ] `utils/i18n.ts` import + map + loader
- [ ] Parity test green
- [ ] `/kudos` confirmed public in `proxy.ts`
- [ ] Route declared dynamic, with the reason in a comment

## Success Criteria
- Both bundles have identical key sets, enforced by a test.
- No hardcoded Vietnamese or English string survives in any board component.
- The header's language switch flips the entire board, including empty states and tooltips.
- `/kudos` is reachable signed out; `/kudos/<uuid>` renders the stub, not a 404.

## Risk Assessment
| Risk | Mitigation |
|------|-----------|
| Copy drifts from the design during translation | VN keys are transcribed from the specs verbatim, then translated — never paraphrased |
| Bundles diverge silently | Parity test, both directions |
| Board statically cached, serving stale data and expired image URLs | `force-dynamic`, with the reason recorded |
| Adding `/kudos` to protected routes by reflex | Explicit step 6 check; the locked decision is public |

## Security Considerations
- Making the route public is a deliberate, recorded decision — the safety of it rests
  entirely on phase 06's grants, not on this phase.
- Nothing in a locale file is data; no user content passes through i18n.

## Next Steps
Phase 10 assembles Track A's components on top of these readers and tempers the result.
