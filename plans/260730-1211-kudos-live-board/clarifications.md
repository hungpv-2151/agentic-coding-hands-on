# Clarifications — Kudos Live Board

MoMorph refs:
- Live board: https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/MaZUn5xHXZ
- Dropdown list hashtag (compose, multi-select ≤5): https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/p9zO-c4a4x
- Dropdown Phòng ban (filter, single-select): https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/WXK5AYB_rG
- Dropdown Hashtag filter (single-select): https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/JWpsISMAaM

## Session 2026-07-30

- Q: Section D sidebar needs Secret Box counts, an "Mở Secret Box" dialog and a prize leaderboard — none of it modelled, and no design for the dialog. How to handle? → A: Defer prizes, ship real stats — compute Kudos received / Kudos sent / hearts received from existing tables; render Secret Box rows as 0 with the button disabled and the leaderboard in its documented empty state "Chưa có dữ liệu"
- Q: TC 71b3ef43 says an unauthenticated visitor can view the Kudos UI, but the schema grants `anon` nothing. Which way? → A: Public read-only board — migrate anon SELECT onto the masked `kudos_feed` plus display-only profile columns; personal sidebar stats and the heart button stay signed-in only
- Q: How much of the SPOTLIGHT BOARD word cloud (layout, tooltip, search, Pan/Zoom) should this plan build? → A: Full interactive canvas — pan, zoom, collision-avoiding layout
- Q: How should new Kudos and heart counts reach an open page? → A: Supabase Realtime subscription
- Q: Full interactive Spotlight — custom SVG + pointer transform, or add d3-cloud? → A: Add d3-cloud
- Q: The Hashtag filter design lists 13 official Vietnamese tags; the DB is seeded with 10 different English ones. Which is authoritative? → A: Reseed to the design's 13 (existing user-invented tags untouched)
- Q: The Phòng ban filter needs ~50 fixed departments; `profiles.department` is nullable free text today. → A: Seeded catalog table + FK from profiles.department
- Q: How much of the heart rules (one per user, no self-like, +1 or +2 on admin special days, exact clawback on un-like)? → A: Full rules — `kudo_hearts` recording the weight it credited, plus a `heart_special_days` config table; no admin UI, rows inserted by SQL
- Q: Spec B.3.2 wants "số hoa thị" at 10/20/50 Kudos received, but the design renders the existing Hero badges (distinct senders, 1-4/5-9/10-20/>20). Which does the card show? → A: Both — Hero badge artwork plus a separate hoa-thị star count with its 10/20/50 tooltip

## Decided without asking (routine)

- Q: Where does the board live? → A: `/kudos`, replacing the current `ComingSoon` stub
- Q: "Xem chi tiết" / card click / Spotlight node all navigate to a detail page that is a separate out-of-scope frame (`QJd9jB9PDt`). → A: Route to `/kudos/[id]` and leave a `ComingSoon` stub there, so the links stay honest rather than dead
- Q: The ALL KUDOS card in the design carries an edit pencil. → A: Omitted — the edit screen is frame `419VXmMy6I`, out of scope
- Q: How are card attachments served, given `kudo_images` RLS is author-only? → A: Server-minted signed URLs via the service-role client, exactly as the storage migration prescribes; the policy is NOT widened
