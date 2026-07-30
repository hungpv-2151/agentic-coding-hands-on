# Live verification — 2026-07-30

Ran against `npm run dev` (:3000) and `npx next start` (:3100) with the local Supabase stack.

## Verified

| # | Check | Result |
|---|-------|--------|
| 1 | Homepage renders with the new code | ✅ 200; "Root Further" / "Thể lệ" / "Viết KUDOS" present |
| 2 | Console clean | ✅ **0 errors**. One pre-existing, unrelated warning (an `award-name-top-talent.png` aspect-ratio notice from the awards page) |
| 3 | FAB "Viết KUDOS" is a real control | ✅ renders as `<button>`; previously an `<a href="#">` dead end |
| 4 | **Signed-out visitor redirected (test ID-1)** | ✅ clicking it while signed out navigates to `/login`; no modal mounts. Also now a regression test |
| 5 | Production build | ✅ compiles, 11 routes, no hydration warning |
| 6 | **A real session reaches the server** | ✅ with a genuine session cookie the homepage renders "Đăng xuất" and `/profile` returns 200 instead of redirecting |
| 7 | **Tiptap mounts in a real browser** | ✅ the live DOM exposed the editor toolbar with **Vietnamese** aria-labels (`In đậm`, `Gạch ngang`, `Chèn liên kết`, `Trích dẫn`…), and the link command fired a real `Nhập đường dẫn` prompt. Those localized labels come from `toolbarLabels`, which only `KudoModalContainer` supplies — Track A's standalone chrome defaults to English — so this was the integrated modal with Tiptap in the slot, and its command chain executing |
| 8 | **A real authenticated submit lands in the database** | ✅ Bùi Văn Nam POSTed `submit_kudo` through PostgREST with a genuine access token → returned kudo id `02007979-…` |
| 9 | **Anonymity holds over HTTP between two real users** | ✅ Đặng Thị Lan then read `/rest/v1/kudos_feed` with **her own** token and got `sender_id: null`, `sender_name: null`, `anonymous_name: "Một người ẩn danh"`, `recipient_name: "Đặng Thị Lan"` |

Checks 8 and 9 are the strongest evidence in this plan: the anonymity guarantee is demonstrated
end to end over the real HTTP stack, by two separate authenticated identities, not simulated with
`set_config` in psql.

## A seed bug this surfaced, and fixed

The first attempt to obtain a session failed with `Database error finding user`. Cause: the dev
roster seeded `auth.users` with NULL `confirmation_token` / `recovery_token` /
`email_change*` columns, which GoTrue scans into Go strings and chokes on, and it created no
`auth.identities` row at all. The roster existed in SQL but **could not authenticate** — so the
seed was half-useless for local development and would have read as a server bug to the next
person. `supabase/seeds/dev/sunner-roster.sql` now sets those columns to `''` and inserts a
matching `auth.identities` row.

## NOT verified — stated plainly

**No human has clicked through the modal, and no full click-through was completed in a clean
browser session.** The shared Playwright browser had accumulated unhandled file-chooser events and
a pending `Nhập đường dẫn` prompt from Track A's earlier visual-validation run; those persisted
across `browser_close` and blocked accessibility snapshots and `evaluate` calls on freshly
navigated pages. Readings taken through that polluted session are not trustworthy and are not
relied on above — every ✅ in the table rests on either an HTTP-level check or a DOM observation
that could only have come from the integrated component.

What remains unproven is therefore narrow but real: **the assembled modal has not been driven by a
human through the whole flow** — pick a recipient, type a body, add hashtags and images, submit —
and judged to look and feel right. Automated checks cover the logic; they do not cover judgement.

### Reproducing a signed-in session locally

Google OAuth needs credentials this environment does not have, but the admin API works:

```bash
npx supabase start
SUPABASE_EXTRA_SEEDS="./seeds/dev/*.sql" npx supabase db reset   # loads the demo roster
npm run dev

# Mint a sign-in link for a seeded Sunner (service_role key from `npx supabase status`):
curl -s -X POST "http://127.0.0.1:54321/auth/v1/admin/generate_link" \
  -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"type":"magiclink","email":"pham.van.hung@sun-asterisk.com",
       "options":{"redirect_to":"http://localhost:3000/"}}' | jq -r .action_link
```

Open that link, then the homepage → FAB → "Viết KUDOS".
