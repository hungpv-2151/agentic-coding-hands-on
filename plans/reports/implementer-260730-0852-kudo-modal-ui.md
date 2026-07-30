# Viết Kudo modal UI — implementation report

Task: phase-01-kudo-modal-ui.md · Figma node 520:11602 → instance 520:11647 ·
MoMorph screen `ihQ26W78P2`, fileKey `9ypp4enmFmdK3YAFJLIu6C`.

## Status
DONE

## Files created

All under `app/(home)/components/kudo-modal/` (line counts):

| File | Lines | Purpose |
|---|---|---|
| `kudo-modal.tsx` | 194 | Shell: overlay, dialog chrome, default VN labels, default 5-sample images, assembles all fields |
| `kudo-modal-types.ts` | 101 | `KudoModalProps`, `KudoModalLabels`, `KudoRecipientOption`, `KudoHashtagOption`, `KudoImageItem`, `KudoModalErrors` |
| `kudo-modal-icons.tsx` | 116 | Bold/Italic/Strikethrough/OrderedList/EditorLink/Quote/Plus/RemoveTiny/Send, inlined + `currentColor` |
| `recipient-field.tsx` | 101 | "Người nhận" — label, search combobox, dropdown listbox, error |
| `title-field.tsx` | 64 | "Danh hiệu" — required field absent from specs, built per locked decision |
| `editor-toolbar.tsx` | 65 | 6 formatting buttons + "Tiêu chuẩn cộng đồng" link (chrome only, no Tiptap) |
| `editor-field.tsx` | 54 | Wraps toolbar + editor slot/fallback placeholder + mention hint |
| `kudo-add-button.tsx` | 30 | Shared "+ Label / Tối đa 5" trigger (hashtag + image) |
| `hashtag-field.tsx` | 130 | Label, chips, catalog+free-text add popover, hide-at-5 |
| `image-field.tsx` | 81 | Label, thumbnails w/ remove badge, hidden file input, hide-at-5 |
| `anonymous-toggle.tsx` | 83 | Checkbox + reveal name input |
| `modal-actions.tsx` | 48 | "Hủy" / "Gửi" footer, reuses shared `IconClose` |

Plus one asset: `public/assets/images/kudo-sample-image.png` (the Figma design's
own 80×80 "Sample Image" placeholder, dedup'd from 5 identical nodes — used as
the default mock for the images row).

No other files were touched.

## Design fidelity notes (EXTRACTED vs INFERRED)

- All spacing/colors/typography for shell, title, recipient field, Danh hiệu
  field, toolbar, hashtag/image add buttons, and footer are EXTRACTED directly
  from Figma via `get_node`/`query_section` (values quoted in code comments).
- Modal panel background `#FFF8E1` and secondary text/border `#999999` have no
  matching token in `styles/theme.css` — used as arbitrary Tailwind values
  (`bg-[#FFF8E1]`, `text-[#999999]`) since no token exists to reuse. Everywhere
  else an exact token match existed (`border-bronze` for `#998C5F`, `bg-gold`
  for `#FFEA9E`, `bg-alert` for the remove-badge `#D4271D`, `text-ink` for
  `#00101A`), it was used instead of a raw hex.
- **INFERRED, flagged**: the selected-hashtag chip visual (pill, border-bronze,
  bg-white, tiny remove icon) — the design's single static frame only shows
  the *empty* hashtag row, no populated chip example exists to extract from.
  Styled to match this modal's own field chrome for consistency.
- **INFERRED, flagged**: checkbox checked-state fill + checkmark glyph — only
  the unchecked variant is visible on this frame (component set `520:14091`'s
  other variants weren't captured). Filled with `bg-ink`/`border-ink` + a
  generic checkmark path, consistent with the modal's dark/gold duotone.
- **INFERRED, flagged**: icon color for the 6 toolbar buttons, the recipient/
  Danh-hiệu chevron, and the Gửi/Hủy icons. MCP does not expose `fills` for
  icon-instance nodes at this depth; color was taken from the sibling text
  color in the same component instance (`ink` where sibling text is ink,
  `#999999` where sibling text is `#999999`, `white` for the icon on the red
  alert badge) — this is the standard code-rules-2a fallback ("closest
  meaningful ancestor fill"), not a guess.
- Danh hiệu field's trailing chevron (Figma node `1688:10437;186:2761`) is
  rendered even though this is a plain text input, not a dropdown — its
  `componentId` (`186:1862`) is byte-identical to the recipient field's
  dropdown indicator, so the design's shared "Text field" component simply
  carries that icon by default. Rendered faithfully, `aria-hidden`, no click
  handler.
- Spec `C`'s stale metadata (`nameTrans` "Trường chọn 'Người nhận'",
  `required=true`) and spec `C.3`'s `others`/`decorative` type were both
  ignored in favor of the unambiguous toolbar structure, per clarifications.md.

## Accessibility

`role="dialog"` `aria-modal="true"` `aria-labelledby="kudo-modal-title"` on the
panel; `useModalDialog` (existing, reused unmodified) supplies Escape-close,
focus trap, body-scroll-lock, and focus-restore. Recipient combobox uses
`role="combobox"`/`aria-expanded`/`aria-haspopup`/listbox+option roles. All
icon-only buttons carry `aria-label`; decorative icons are `aria-hidden`.

## Responsive

Below `lg`: recipient/Danh-hiệu rows stack label-above-input
(`flex-col lg:flex-row`), footer buttons stack (`flex-col sm:flex-row`), modal
uses `w-full max-w-[752px]` with `p-4` outer gutter so it never touches the
viewport edge on mobile. Panel scrolls internally past `max-h-[90vh]`.

## Visual validation

Followed the `momorph-implement-design` skill's Phase 3 loop. `proxy.ts` gates
every route except `/`, `/awards`, `/kudos` (site already past its
`NEXT_PUBLIC_LAUNCH_AT`), so a temporary preview page was created at
`app/awards/tmp-kudo-modal-preview/page.tsx` (public-prefix workaround — see
`.claude/agent-memory/implementer/feedback_momorph-preview-gate-workaround.md`),
screenshotted with Playwright, compared side-by-side against
`plans/260730-0831-viet-kudo-modal/evidence/viet-kudo-design.png`, cross-checked
with `getBoundingClientRect` (dialog width exactly 752px, editor min-height
exactly 120px as authored), then **deleted** before finishing. `git status`
confirms only `app/(home)/components/kudo-modal/` and
`public/assets/images/kudo-sample-image.png` are new; no other tracked file
was touched. `npx tsc --noEmit` passes with zero errors.

## Exact `KudoModal` prop interface (for Phase 05)

```ts
export interface KudoRecipientOption {
  id: string;
  name: string;
}

export interface KudoHashtagOption {
  id: string;
  label: string;
}

export interface KudoImageItem {
  id: string;
  url: string;
  alt?: string;
}

export interface KudoModalErrors {
  recipient?: string;
  title?: string;
  body?: string;
  hashtags?: string;
  images?: string;
  anonymousName?: string;
}

export interface KudoModalLabels {
  title: string;
  recipientLabel: string;
  recipientPlaceholder: string;
  noRecipientResults?: string;
  titleFieldLabel: string;
  titleFieldPlaceholder: string;
  titleHintExample: string;
  titleHintUsage: string;
  communityGuidelinesLabel: string;
  editorPlaceholder: string;
  mentionHint: string;
  hashtagLabel: string;
  imageLabel: string;
  maxCountSuffix: string; // shared "Tối đa 5" suffix for both add buttons
  anonymousLabel: string;
  anonymousNameLabel: string;
  anonymousNamePlaceholder: string;
  removeHashtagAriaLabel: string;
  removeImageAriaLabel: string;
  cancelLabel: string;
  submitLabel: string;
}

export interface KudoModalProps {
  onCancel: () => void;
  onSubmit: () => void;
  submitting?: boolean; // default false; disables the "Gửi" button

  recipientOptions: KudoRecipientOption[];
  recipientQuery: string;
  onRecipientQueryChange: (value: string) => void;
  selectedRecipient: KudoRecipientOption | null;
  onSelectRecipient: (recipient: KudoRecipientOption) => void;

  titleValue: string;
  onTitleChange: (value: string) => void;

  editorSlot?: React.ReactNode; // Phase 04 injects Tiptap here; undefined → disabled placeholder
  communityGuidelinesHref?: string;

  hashtagCatalog: KudoHashtagOption[];
  selectedHashtags: KudoHashtagOption[];
  onAddHashtag: (hashtag: KudoHashtagOption) => void;
  onRemoveHashtag: (hashtagId: string) => void;
  onCreateHashtag: (label: string) => void; // free-text chip creation (Enter/blur in the add popover)

  images: KudoImageItem[];
  onAddImage: (files: FileList) => void; // fired by the hidden <input type="file"> onChange
  onRemoveImage: (imageId: string) => void;

  isAnonymous: boolean;
  onAnonymousChange: (value: boolean) => void;
  anonymousName: string;
  onAnonymousNameChange: (value: string) => void;

  errors?: KudoModalErrors; // per-field messages, only rendered when set
  labels?: Partial<KudoModalLabels>; // overrides DEFAULT_LABELS (Vietnamese design copy)
}
```

Also exported: `KUDO_MODAL_DEFAULT_IMAGES` (the 5-sample-image array, in case a
demo/storybook harness wants the same default without duplicating the asset
path).

## Open items for Phase 05 / design owner (carried from clarifications.md)

1. "Tiêu chuẩn cộng đồng" link has no destination — `communityGuidelinesHref`
   is optional and renders `undefined` (no navigation) until supplied.
2. Anonymous-name field label/placeholder/max-length are provisional
   (`anonymousNameLabel`/`anonymousNamePlaceholder` defaults are placeholder
   copy, `maxLength={50}` hardcoded per the clarifications.md assumption) —
   confirm with the design owner and override via `labels`.
3. `titleValue` has no enforced `maxLength` — the 100-char assumption in
   clarifications.md was not baked into the UI since it's flagged unresolved;
   Phase 05 can enforce it via `errors.title` or add a prop later.

## Status
DONE
**Summary:** All 12 files built, pixel-checked against the Figma frame, fully
typed and prop-driven, zero `tsc` errors, no files outside scope touched.
**Concerns/Blockers:** None blocking. Three inferred visual details (chip
style, checkbox checked-state, toolbar icon colors) are flagged above since
Figma didn't expose ground truth for them at this MCP depth — worth a quick
designer eyeball once Phase 05 wires real data and a populated hashtag/anon
state exists to compare against.
