# Clarifications — Prelaunch Countdown Page

## Session 2026-07-21
- Q: Where should the countdown's launch/activation time come from? → A: Env var `NEXT_PUBLIC_LAUNCH_AT` (ISO-8601), single source for proxy gating + client countdown
- Q: When the countdown reaches 00:00:00 on /prelaunch, what happens client-side? → A: Auto-redirect to `/todo`
- Q: If `NEXT_PUBLIC_LAUNCH_AT` is missing/unparseable, how should the app behave? → A: Show a 403 (via /prelaunch), gate treats "unset" as before-launch
- Q: The MoMorph 403 screen (T3e_iS9PCL) has no design data yet — how to build 403? → A: Skip bespoke 403 design, use a plain "Configuration error" fallback

## Notes
- MoMorph 403 screen T3e_iS9PCL: in_progress, no image/specs/node-tree available — cannot reproduce; plain fallback per decision above.
