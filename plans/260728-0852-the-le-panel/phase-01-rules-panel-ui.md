# Phase 01 — Rules panel UI (Track A)

## Context Links

- MoMorph: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/b1Filzi9i6
- fileKey `9ypp4enmFmdK3YAFJLIu6C` · screenId `b1Filzi9i6` · Figma node `3204:6051`
- [clarifications.md](./clarifications.md) · [plan.md](./plan.md)
- Test cases: `.momorph/testcases/b1Filzi9i6-Thể lệ UPDATE.csv`

## Overview

- **Priority:** High
- **Status:** Complete
- Pixel-perfect presentational UI for the "Thể lệ" panel.

**Delivered:**
- `components/rules-panel.tsx`, `components/rules-hero-tier-list.tsx`, `components/rules-badge-grid.tsx`, `components/rules-panel-footer.tsx` (all < 200 lines)
- `components/icons.tsx` extended with `IconClose`, `IconPen` (shared across FAB + panel)
- 10 raster badge + hero-tier PNGs in `public/assets/images/`

## Out of scope

Mounting, open/close state, routing, i18n wiring, Supabase, the KUDOS form.
Track B owns all of those.

## Integration contract

`components/rules-panel.tsx`, `"use client"`, fully controlled:

- `onClose: () => void`
- `onWriteKudos: () => void`
- `writeKudosDisabled?: boolean`
- text content props, defaulting to the Vietnamese Figma copy

Must NOT touch: `locales/**`, `types/i18n.ts`, `types/fab.ts`,
`app/(home)/components/floating-action-button.tsx`, `app/(home)/page.tsx`.

## Success Criteria

- Renders tiêu đề, mô tả, danh sách thưởng, 6 huy hiệu, footer with the 2 buttons
- Content region scrolls on overflow, stays fixed when it fits; footer stays visible
- "Đóng" secondary/outlined (X icon + text); "Viết KUDOS" primary gold (pen icon + text)
- Hover changes color/elevation; disabled is dimmed and rejects clicks
- `npx tsc --noEmit` and `npm run lint` clean
- Visual validation loop matches the MoMorph frame
- Each file under 200 lines
