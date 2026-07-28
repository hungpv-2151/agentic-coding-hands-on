# specs.md — Thể lệ UPDATE

- screenId: `b1Filzi9i6`
- figma node: `3204:6051`
- fileKey: `9ypp4enmFmdK3YAFJLIu6C`
- design items: 4

## Screen Overview

Panel "Thể lệ" displays the program rules content. It is a modal/panel surface: the
footer exposes a "Đóng" action that closes it and returns to the previous content.
Source does not state how the panel is opened, nor any URL/route for it.

## UI Elements

| No | id | Type | Name | Notes |
|----|----|------|------|-------|
| A | 3204:6053 | others / info_block | Panel nội dung thể lệ | Container. Displays: tiêu đề, mô tả, danh sách thưởng, 6 huy hiệu, 2 nút "Đóng"/"Viết KUDOS" |
| B | 3204:6092 | button (icon_text) | Nút hành động (Footer modal) | Footer holding the two action buttons |
| B.1 | 3204:6093 | button (icon_text) | Nút "Đóng" | Icon "X" + text; secondary/outlined style |
| B.2 | 3204:6094 | button (icon_text) | Nút "Viết KUDOS" | Pen icon + text; primary style (gold) |

Explicit fixed count: **6 huy hiệu** (badges) inside panel A.

## Validation Rules

None. No design item declares `required`, `dataType`, `format`, `minLength`,
`maxLength`, `defaultValue`, or a validation note. This screen has no input fields.

## User Interactions

- A: scroll the panel content when it is too long ("Scroll khi quá dài").
- B.1 "Đóng": click closes the modal/panel and returns to the previous content.
- B.1 "Đóng": hover produces a hover effect.
- B.2 "Viết KUDOS": click opens the "Viết KUDOS" input modal.
  Navigation action `on_click` → linked frame `520:11602` ("Viết Kudo").
- B (both footer buttons): hover changes color/elevation.
- B (both footer buttons): disabled state is dimmed and does not accept clicks.

## Functional / Business Rules

- Panel content is static informational content (title, description, prize list, 6 badges).
- Closing returns the user to the content shown before the panel.
- "Viết KUDOS" is the entry point to the KUDOS submission form.

## Security Considerations

None stated. Source declares no access permission, role, authentication, or
session rule for this panel.
