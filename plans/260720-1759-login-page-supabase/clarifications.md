# Clarifications — Login Page (/login) with Supabase

Screen: Login — https://momorph.ai/files/9ypp4enmFmdK3YAFJLIu6C/screens/GzbNeVGJHz
File: SAA 2025 - Internal Live Coding (fileKey: 9ypp4enmFmdK3YAFJLIu6C, screenId: GzbNeVGJHz)

## Session 2026-07-20

- Q: How to handle auth so it's testable on LOCAL Supabase (Google OAuth needs real creds)? → A: Google OAuth full plumbing (config.toml + .env + callback route) PLUS a dev-only email/password fallback for local testing. Design UI stays Google-only.
- Q: Successful login redirects to `/todo` which doesn't exist — target? → A: Create a minimal protected /todo page (shows logged-in user + logout) so the full login→session→redirect→logout loop is testable end-to-end.
- Q: Header VN/EN language selector scope? → A: Lightweight functional switcher toggling the login page's own strings (VN/EN) via a small dictionary + NEXT_LOCALE cookie. No heavy i18n framework.
- Q: Source of hero artwork + Sun* logo? → A: Download the real assets from the MoMorph/Figma design for a pixel-faithful result.

## Resolved from specs/test-cases (no user input needed)

- Login button → Supabase Google OAuth → on success redirect `/todo`. All Google accounts allowed.
- Loading state: button disabled + loading indicator during auth.
- Error (auth fail/cancel): show "Đăng nhập không thành công. Vui lòng thử lại."
- Access control: authenticated user hitting /login → redirect to /todo; unauthenticated → show login; after logout → back to /login.
- Language default VN; VN flag + "VN" + chevron; dropdown opens on click; hover pointer/highlight.
- Header: logo top-left (non-interactive), language selector top-right. Footer fixed bottom, centered "Bản quyền thuộc về Sun* © 2025".

## Tech constraints (this Next.js — read node_modules/next/dist/docs)

- Next.js 16.2.10 — `middleware.ts` is renamed to **`proxy.ts`** (default export `proxy(req)`, Node.js runtime). Use proxy.ts for auth redirects.
- React 19.2.4, Tailwind v4 (`@import "tailwindcss"`), app router, Geist fonts.
- `cookies()` from `next/headers` is async — `await cookies()`.
- Supabase local: API :54321, site_url http://localhost:3000, Next dev :3000.
