# viewpoints.md — Thể lệ UPDATE

Resolved packaged references: `Dialog_popup`, `Scrollbar`.
Only branches overlapping this screen's explicit source content are kept.

## From `Dialog_popup`

### Check layout/content/action of dialog/popup

- Check layout — position of dialog/popup; title position/text/style; description
  position/text/style; Close button position/text/style.
  → overlaps A (tiêu đề, mô tả, danh sách thưởng, 6 huy hiệu) and B (2 nút).
- Check action with ACTIVE button — click Close button → dialog closes.
  → overlaps B.1 "Đóng".
- Check action with INACTIVE button — click a disabled button → nothing happens.
  → overlaps B "Disabled là mờ và không nhận click".
- Check action with link/other buttons in dialog → overlaps B.2 "Viết KUDOS".

## From `Scrollbar`

### Display conditions

- Content does not exceed the container limit (short content) → no scrollbar.
- Content exceeds the container limit (long content) → scrollbar displayed,
  content scrolls correctly.
  → overlaps A "Scroll khi quá dài".

## Excluded (present in packaged references, NOT explicit in this screen's source)

Click-outside-to-close, drag to move, resize by corners, dismiss-on-timeout,
zoom in/out, rotate screen, reload while open, Tab focus order / keyboard
activation, copy-paste and Ctrl+A inside the panel, background-screen scroll
lock. Source states none of these, so they are not carried into categories.
