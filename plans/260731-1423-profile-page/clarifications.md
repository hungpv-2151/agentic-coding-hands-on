# Clarifications — Profile Page

## Session 2026-07-31

- Q: Whose profile does `/profile` render, given the board already links to `/profile?id={profileId}` but the screen is "Profile bản thân"? → A: Both — own profile with no `?id`, another Sunner's with `?id`. On another Sunner's profile you can send them a Kudo: a bar designed like live-board item `38343` (`mms_A.1_Button ghi nhận`, node `2940:13449`) rendered in the position of profile item `107677` (`mms_B_Thống kê`, node `362:5073`), i.e. it replaces the whole stats card.
- Q: The orange "Spam" chip (`mms_D.3.1_Status`, variant set `662:14869`) has no moderation model anywhere in the schema or specs. Build it? → A: Defer — never render. Keep a typed `status` field on the card shape so it can light up later without reshaping anything. Same treatment the Secret Box already got.
- Q: What are the KUDOS dropdown's options and default (design shows "Đã gửi (5)")? → A: "Đã nhận (N)" / "Đã gửi (N)", both counts from `profile_kudos_stats`, defaulting to Received.
- Q: `public.profiles` grants `update (full_name, avatar_url, department)` but the design shows no edit affordance. Add editing? → A: Read-only. No write surface on this page.
- Q: Should the write bar on another Sunner's profile pre-fill them as the Viết Kudo recipient? → A: Yes — add an optional `presetRecipient` prop to `KudoModalContainer`, which currently starts its recipient state at `null`.
- Q: How do the 6 badge circles ("Bộ sưu tập icon của tôi", B2–B7) render while the Secret Box is deferred? → A: All 6 grey using the real `badge-*.png` assets desaturated, driven by an `unlockedBadges: string[]` that is always empty today.
- Q: How does the profile KUDOS feed page? → A: Infinite scroll, reusing the board's keyset cursor and `BoardFeedLoader`.
- Q: Secret Box treatment on your own profile (rows B.4/B.5 + "Mở Secret Box")? → A: Match the board sidebar — 0 / 0 with the button disabled, sourced from the same deferral.
- Q: `kudos_feed` masks anonymous senders but `profile_kudos_stats.kudos_sent` counts them, so "Đã gửi (25)" beside 20 cards on a stranger's profile leaks how many they sent anonymously. How should Sent behave? → A: Sent is self-only. Own profile lists ALL your Kudos including anonymous ones, via a definer view scoped to the caller. Other profiles offer only "Đã nhận" — no Sent option, no count.

## Assumptions taken without asking (flag at review)

- The badge-row heading is first-person ("Bộ sưu tập icon của tôi"). On another Sunner's profile it renders the neutral variant — VN "Bộ sưu tập icon", EN "Icon collection" — since the possessive would be wrong. Both keys ship in `locales/{vi,en}/profile.json`.
- Dropdown labels stay person-neutral ("Đã nhận"/"Đã gửi", as the design already writes them), so they read correctly on both faces of the route.
- `?id` equal to the viewer's own profile id canonicalizes to the self view rather than rendering a stranger's version of your own page.
