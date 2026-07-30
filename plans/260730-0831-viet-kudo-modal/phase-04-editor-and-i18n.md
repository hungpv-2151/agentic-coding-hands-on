# Phase 04 — Rich-text editor and i18n (Track B)

## Context links
- Plan overview: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Depends on: [phase-03-server-actions-and-data-access.md](./phase-03-server-actions-and-data-access.md) (for `types/kudos.ts` and `searchMentionables`)
- i18n precedent: `utils/i18n.ts`, `types/i18n.ts`, `locales/{vi,en}/awards.json`, `utils/awards-locale-parity.test.ts`

## Overview

**Priority:** High · **Status:** ✅ Complete (2026-07-30) · **Owner:** orchestrator

Wire Tiptap into the editor slot Phase 01 leaves, and add the VN/EN string bundle.

## Key insights

- Tiptap **3.29.2** declares `react: ^17 || ^18 || ^19` — verified compatible with this
  repo's React 19.2.4. `@tiptap/pm` and `@tiptap/core` must be pinned to the same 3.29.2.
- Tiptap renders to the DOM and must be a Client Component with `immediatelyRender: false`;
  rendering it during SSR causes a hydration mismatch under the App Router.
- `StarterKit` v3 covers bold, italic, strike, ordered list, blockquote **and link** — all six
  toolbar buttons. ⚠️ **CORRECTION (2026-07-30):** Do NOT install `@tiptap/extension-link` separately;
  it is bundled in StarterKit. Registering both causes a duplicate-extension error.
  Only `@tiptap/extension-mention` is needed as a separate install.
- The mention suggestion list must query the **server**, not a client-held roster —
  `searchMentionables` from Phase 03 is the source.

## Requirements

**Functional**
- Toolbar: bold, italic, strike, ordered list, link, blockquote — each reflecting the
  active mark state at the cursor (specs C.1–C.6, tests ID-27 … ID-32).
- Link button opens a URL prompt and inserts an anchor (test ID-31).
- `@` opens a Sunner suggestion list; selecting inserts a mention node (ID-12, ID-13, ID-33).
- Editor emits both `body_html` and `body_text` so validation can measure real content.
- Every user-visible string resolves through the locale bundle.

**Non-functional**
- No hydration warnings.
- Editor bundle loads only with the modal, not on first paint of the homepage.

## Related code files

**Create**
- `components/rich-text-editor/kudo-editor.tsx` — the Tiptap instance + slot content.
- `components/rich-text-editor/editor-toolbar.tsx` — the six buttons + community link.
- `components/rich-text-editor/mention-suggestion.ts` — suggestion config hitting Phase 03.
- `locales/vi/kudos.json`, `locales/en/kudos.json`

**Modify**
- `package.json` — add the five Tiptap packages at 3.29.2.
- `utils/i18n.ts` — `kudosMessages` map + `getKudosMessages()`.
- `types/i18n.ts` — `KudosMessages`.

## Implementation steps

1. Install `@tiptap/react @tiptap/core @tiptap/pm @tiptap/starter-kit
   @tiptap/extension-mention`, all `3.29.2`. (Link is bundled in StarterKit; do not install separately.)
2. Build `kudo-editor.tsx` as a `"use client"` component using `useEditor` with
   `immediatelyRender: false`. Configure `StarterKit` and disable the nodes the design
   does not offer (headings, horizontal rule, code block) so the toolbar and the
   sanitizer allowlist agree.
3. Configure `Link` with `openOnClick: false` and `autolink: false`; validate the URL
   before insertion and reject non-`http(s)`/`mailto` schemes client-side too.
4. Configure `Mention` with a `suggestion` that calls `searchMentionables`, debounced,
   rendering a keyboard-navigable list (↑/↓/Enter/Escape).
5. Surface `editor.getHTML()` and `editor.getText()` upward on every update so the
   parent can validate and submit.
6. Build `editor-toolbar.tsx` against Phase 01's chrome, binding each button to its
   `editor.chain().focus().toggleX().run()` and reflecting `editor.isActive('x')` as the
   pressed state. Include the "Tiêu chuẩn cộng đồng" link — see the open question in
   `clarifications.md` about its destination.
7. Author `locales/vi/kudos.json` with the exact VN copy from the design; auto-translate
   into `locales/en/kudos.json`. Cover: modal title, all field labels, all placeholders,
   both "Danh hiệu" hints, the mention hint, "Tối đa 5" ×2, the anonymous label,
   "Hủy"/"Gửi", and every validation message.
8. Wire `kudosMessages` + `getKudosMessages()` into `utils/i18n.ts` following the
   `awardsMessages` pattern exactly.
9. Add `utils/kudos-locale-parity.test.ts` mirroring `awards-locale-parity.test.ts` —
   assert both bundles carry identical key sets, so a missing translation fails the suite.

## Todo list

- [x] Tiptap packages installed at matching 3.29.2 (5 packages, not 6 — link is bundled)
- [x] `kudo-editor.tsx` with `immediatelyRender: false`
- [x] `editor-toolbar.tsx` with active-state reflection
- [x] Link insertion with scheme validation (using StarterKit's Link extension)
- [x] `@`-mention suggestion wired to the server
- [x] `locales/{vi,en}/kudos.json`
- [x] `utils/i18n.ts` + `types/i18n.ts` extended
- [x] Locale parity test

## Success criteria

- All six toolbar buttons format the selection and show pressed state (ID-27 … ID-32).
- Typing `@Nguyen` lists matching Sunners; selecting inserts a mention (ID-12/13/33).
- `npm run build` produces no hydration warning.
- Switching locale to EN translates every string in the modal — none hard-coded.
- The parity test fails if a key exists in one bundle but not the other.

## Risk assessment

| Risk | Mitigation |
|------|-----------|
| Tiptap SSR hydration mismatch | `immediatelyRender: false`, client-only mount. |
| Version skew across Tiptap packages | Pin all six to exactly 3.29.2; `@tiptap/pm` must match `@tiptap/core`. |
| Editor markup exceeds the sanitizer allowlist | Disable unused StarterKit nodes so the two lists are defined together. |
| Mention search floods the server | Debounce ~250 ms and cap at 10 results. |
| Six new deps on a deliberately lean repo | Accepted trade-off recorded in `clarifications.md`; note the bundle-size delta in the changelog. |

## Security considerations

- Client-side URL validation is a UX nicety; Phase 03's sanitizer remains authoritative.
- Mention search returns only `id`, `full_name`, `avatar_url` — never emails.

## Next steps

Unblocks Phase 05 (integration).
