---
title: Viết Kudo modal — "Gửi lời cám ơn và ghi nhận đến đồng đội"
status: completed
work_type: feature
discipline: interactive
level: medium
branch: feat/viet-kudo-modal
sdd: off
spec_waived: "Design-driven UI feature — MoMorph specs (26 items) + test cases (57) on frame ihQ26W78P2 are the authoritative spec source."
blockedBy: []
blocks: []
completed_date: 2026-07-30
---

# Plan — Viết Kudo modal

MoMorph: [Viết Kudo](https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/ihQ26W78P2)
· screenId `ihQ26W78P2` · Figma node `520:11602`
Decisions: [clarifications.md](./clarifications.md) · Design: [evidence/viet-kudo-design.png](./evidence/viet-kudo-design.png)

## Goal

Build the "Gửi lời cám ơn và ghi nhận đến đồng đội" modal: recipient autocomplete,
a required "Danh hiệu" title, a Tiptap rich-text body with `@`-mentions, 1–5
hashtags, 0–5 image uploads, an anonymous toggle, and a real submit that persists
to Supabase. Reachable from the Rules panel's existing `onWriteKudos` hook and
from a new direct FAB action. Bilingual VN/EN.

**This plan also establishes the repository's first database layer** — Supabase
has been auth-only until now (zero migrations). That makes Phase 02 the
highest-risk phase and the one every later Kudos screen will build on.

## Two tracks (parallel, non-blocking)

| Track | Phase | Owner | Status |
|-------|-------|-------|--------|
| A | [phase-01-kudo-modal-ui.md](./phase-01-kudo-modal-ui.md) | background `implementer` + `momorph-implement-design` | ✅ Complete (2026-07-30) |
| B | [phase-02-supabase-schema-and-storage.md](./phase-02-supabase-schema-and-storage.md) | orchestrator | ✅ Complete (2026-07-30) |
| B | [phase-03-server-actions-and-data-access.md](./phase-03-server-actions-and-data-access.md) | orchestrator | ✅ Complete (2026-07-30) |
| B | [phase-04-editor-and-i18n.md](./phase-04-editor-and-i18n.md) | orchestrator | ✅ Complete (2026-07-30) |
| — | [phase-05-integration-and-tempering.md](./phase-05-integration-and-tempering.md) | orchestrator + `tester` + `reviewer` | ✅ Complete (2026-07-30) |

Track A and Track B are **parallel-runnable** — neither blocks the other. Track A
builds the presentational modal against the prop contract Track B's types declare;
integration swaps the mock data for real Server Actions.

Within Track B the phases chain: 02 → 03 → 04.

## File ownership (no overlap)

| Owner | Files |
|-------|-------|
| Track A | `app/(home)/components/kudo-modal/*` (presentational components only) |
| Track B — 02 | `supabase/migrations/*`, `supabase/seeds/**` |
| Track B — 03 | `app/(home)/components/kudo-modal/actions.ts`, `utils/kudos/*`, `types/kudos.ts` |
| Track B — 04 | `components/rich-text-editor/*`, `locales/{vi,en}/kudos.json`, `utils/i18n.ts`, `types/i18n.ts`, `package.json` |
| Phase 05 | `app/(home)/components/home-floating-actions.tsx`, `floating-action-button.tsx`, all `*.test.tsx` |

## Key dependencies

- **Tiptap 3.29.2** (`@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-mention`,
  `@tiptap/pm`) — verified peer-compatible with React 19.2.4. (Link is bundled in StarterKit.)
- **Supabase CLI** (already a devDependency, `supabase@^2.109.1`) for `migration new` / `db reset`.
- Reuses `utils/use-modal-dialog.ts` — do **not** write a second dialog hook.
- Reuses `utils/supabase/{client,server}.ts` and the `utils/i18n.ts` bundle pattern.

## Out of scope

- The `/kudos` detail page, the Kudos Live Board, View Kudo, and edit/spam/admin
  screens (frames `QJd9jB9PDt`, `MaZUn5xHXZ`, `onDIohs2bS`, `419VXmMy6I`, admin set).
  `app/kudos/page.tsx` stays a `ComingSoon` stub.
- Notifications to the recipient.
- The iOS frames (`[iOS] Sun*Kudos_*`).
- Moderation/approval of submitted Kudos.

## Verification

`npm run lint` · `npm test` (366 tests green across 19 files — all passing)
· `npx supabase db reset` applies migrations and seed cleanly from scratch
· RLS and anonymity verified by `evidence/verify-kudos-rls.sql` and `evidence/verify-submit-rpc.sql`
