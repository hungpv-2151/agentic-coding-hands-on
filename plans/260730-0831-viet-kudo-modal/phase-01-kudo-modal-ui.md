# Phase 01 — Viết Kudo modal UI (Track A)

## MoMorph refs
- Viết Kudo: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/ihQ26W78P2
- Clarifications: [clarifications.md](./clarifications.md)

**Priority:** High · **Status:** ✅ Complete (2026-07-30) · **Owner:** background `implementer` + `momorph-implement-design`

## Goal

Code the modal pixel-faithfully from Figma node `520:11602` as presentational
components under `app/(home)/components/kudo-modal/`, driven entirely by props and
mock data taken from the design.

## Must honor

- Reuse `utils/use-modal-dialog.ts` for Escape / focus trap / scroll lock — do not write another.
- Use `styles/theme.css` tokens and `styles/fonts.ts` (`montserrat`); no new arbitrary hex.
- Build the **"Danh hiệu"** field (required, both hint lines) — it is in the design but absent from the specs.
- Render the "Tiêu chuẩn cộng đồng" toolbar link; leave its `href` a prop with no destination wired.
- The editor body is a **slot** — Phase 04 injects Tiptap. Render the toolbar chrome only.
- Mock recipients/hashtags/images come from the Figma design content. **Do not invent data.**

## Out of scope

- Tiptap wiring, Server Actions, Supabase, i18n bundles, entry-point wiring, tests.

## Integration contract

Export a `KudoModal` whose props cover: recipient options + search callback, hashtag
catalog + add/remove callbacks, image list + add/remove callbacks, anonymous toggle
state, per-field error strings, `submitting` flag, and `onCancel`/`onSubmit`.
Report the exact prop interface back so Phase 05 can wire real data to it.
