# Clarifications — Homepage SAA

## Session 2026-07-22
- Q: How should `/` fit the routing given the existing prelaunch gate? → A: Public `/` (option 1). BUT the prelaunch gate still locks EVERYTHING incl. the homepage before launch (signed-out → /login, signed-in → /prelaunch). Homepage is public ONLY after launch. Unauthenticated users still see the Profile icon; clicking it redirects to /login. Authenticated users: Profile icon turns gold `#FAE287` and opens the dropdown.
- Q: Build scope for links to Awards Information / Sun* Kudos detail / Profile (none exist)? → A: Homepage only + stubs. Unbuilt targets are placeholder "coming soon" routes (/awards, /kudos, /profile).
- Q: How real should the notification bell + admin-only "Admin Dashboard" be? → A: Presentational only. Bell + avatar dropdown (Profile/Logout) for authed users; no notifications backend, no admin role/DB. Bell opens an empty/placeholder panel.
- Q: FAB ("Thể lệ" / "Viết KUDOS") behavior + hero countdown source? → A: FAB stubs — toggles open/closed, two buttons link to placeholder targets. New hero countdown component (DAYS/HOURS/MINUTES; hides "Coming soon" at zero, holds 00). [Countdown source revised below.]

## Session 2026-07-22 (revision — gate redefinition)
- Q: Where does /prelaunch sit relative to /login and how does it gate the site? → A: /prelaunch sits BEFORE /login. Before the time, it blocks the ENTIRE web for EVERYONE (authenticated AND unauthenticated) — every route redirects to /prelaunch, and /login is NOT reachable yet. This overrides the earlier "public `/`" nuance: `/` is unreachable before the time.
- Q: What happens when the prelaunch countdown ends? → A: /prelaunch redirects to the homepage `/` (NOT /todo). `POST_LAUNCH_PATH` changes from `/todo` to `/`.
- Q: How does a user log in after launch? → A: On the homepage (public after launch), the user clicks the Profile icon on the right of the header → /login. Post-login lands back on `/`.
- Q: Do the prelaunch gate and the homepage hero countdown target the same instant? → A: Two SEPARATE instants. `NEXT_PUBLIC_LAUNCH_AT` = site-open gate (prelaunch retires → homepage). NEW `NEXT_PUBLIC_EVENT_AT` = the awards ceremony instant the homepage hero counts down to. Both countdowns stay meaningful.
