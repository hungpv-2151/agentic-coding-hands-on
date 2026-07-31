# Phase 08 — Hearts toggle + realtime liveness

Track B · owner: orchestrator · depends on phase 07 · chains into phase 09

## Context Links
- Plan: [plan.md](./plan.md) · Decisions: [clarifications.md](./clarifications.md)
- Phase 06 defines `kudo_hearts` / `heart_special_days`: [phase-06](./phase-06-schema-departments-hearts-and-anon-reads.md)
- Prior art: `app/(home)/components/kudo-modal/actions.ts` (Server Action shape),
  `app/login/actions.ts`, `components/toast.tsx` (the Copy Link toast)

## Overview
**Priority:** High. **Status:** not started.
Make the heart button real — including the special-day weighting and its exact clawback —
and make the board actually live without breaking sender anonymity.

## Key Insights
1. **A plain `postgres_changes` subscription on `public.kudos` cannot work here, and trying
   to make it work is the single most dangerous thing in this plan.** Realtime applies RLS
   to each subscriber; the only select policy on `kudos` is author-only, so other users
   receive nothing. The "fix" that suggests itself — widening the policy — would ship
   `sender_id` for every anonymous Kudo to every connected browser. **Do not widen it.**
2. **Broadcast a masked signal instead.** A trigger on `kudos` insert sends only the new
   Kudo's `id` on a board topic; the client re-fetches that id through `kudos_feed`, which
   masks. The payload carries no identity, so it is safe for `anon` too.
   *This needs verifying against the installed Supabase version before it is built* —
   confirm the database-broadcast helper (`realtime.send` / `realtime.broadcast_changes`)
   and its private-channel authorization exist. If it does not, fall back to interval
   polling of page 1 (documented, not silently).
3. **Hearts can subscribe directly.** `kudo_hearts` has a `using (true)` select policy and
   the row names the *liker*, not the Kudo's sender — so `postgres_changes` on that table is
   both functional and safe. Note `weight` is withheld from client grants, so the client
   recomputes the count from the feed rather than summing payloads.
4. **The toggle must be a Server Action, not a client insert.** The weight comes from
   `heart_special_days`, which no client role may read.
5. **Optimistic UI needs a real rollback.** Reverting on failure matters most for the
   no-self-like and one-per-user refusals, which the server enforces and the client only
   *predicts*.

## Requirements
**Functional**
- `toggleHeart(kudoId)` Server Action: inserts with today's weight, or deletes the caller's
  existing row. Returns `{ ok, hearted, heartCount }` or a typed refusal.
- Refuses: no session, own Kudo, missing Kudo. Idempotent under double-submit.
- Un-liking removes exactly the weight that was credited.
- `copyKudoLink` is client-side `navigator.clipboard` + the existing toast
  ("Link copied — ready to share!", TC 0adfd7ce).
- New Kudos appear at the top of the feed and bump the Spotlight total, live.
- Heart counts update live on visible cards.

**Non-functional**
- One realtime channel for the page, torn down on unmount.
- Realtime failure degrades to a static board — never an error screen.
- Signed-out visitors get the live feed but no heart button.

## Architecture
```
click heart ─► toggleHeart() Server Action
                 ├─ current_profile_id() or refuse
                 ├─ reject if sender_id = caller           (RLS also enforces)
                 ├─ weight := multiplier for today, else 1 (heart_special_days)
                 └─ insert ⇄ delete on kudo_hearts
                                │
kudos insert ─► trigger ─► realtime broadcast { kudoId }  (NO sender in payload)
                                │
kudo_hearts change ─► postgres_changes ─► bump count
                                │
                     use-board-realtime.ts ─► re-fetch via kudos_feed
```

## Related Code Files
**Create** — `app/kudos/actions.ts` (`toggleHeart`), `utils/kudos/use-board-realtime.ts`,
`supabase/migrations/<ts>_broadcast_new_kudos.sql` (trigger + channel authorization)
**Modify** — none in Track A; phase 10 wires the callbacks.

## Implementation Steps
1. **Verify the realtime capability first** — check the installed `@supabase/supabase-js`
   and the Supabase version for the database-broadcast helper and private-channel
   authorization. Write the finding into this file before building. If unavailable, take the
   polling fallback and say so in the plan, the code comment, and the completion report.
2. **Broadcast trigger migration.** `after insert on public.kudos`, send `{ kudoId: new.id }`
   on a fixed board topic. `security definer`, `set search_path = ''`.
   Assert in a comment — and in the evidence script — that the payload contains
   **only** the id. Add the authorization policy the private-channel API requires so
   `anon` may subscribe read-only.
3. **`toggleHeart` Server Action.** `"use server"`. Resolve the profile id; refuse without
   one. Look up `heart_special_days` for `current_date` (server-side, service-free — the
   action runs with the caller's session, and the table has no client grants, so read it
   through a narrow `security definer` function that returns just the multiplier).
   Insert `{ kudo_id, profile_id, weight }`; on PK conflict, delete instead. Re-read
   `heart_count` from `kudos_feed` and return it, so the client never computes the number.
4. **`use-board-realtime.ts`.** One channel: the broadcast topic for new Kudos, plus
   `postgres_changes` on `kudo_hearts`. Debounce bursts (an event-day spike is real),
   cap the prepend buffer, and clean up in the effect's teardown. Wrap subscribe in
   try/catch — a failure logs and leaves the board static.
5. **Copy Link** — client helper reusing `components/toast.tsx`. Guard
   `navigator.clipboard` being absent (non-secure contexts) with a visible failure rather
   than a silent no-op.
6. Unit-test the pure parts: weight resolution, the toggle's refusal branches, and the
   realtime reducer (prepend, dedupe by id, count bump) as a plain function.

## Todo List
- [ ] Verify realtime database-broadcast support; record the finding here
- [ ] Broadcast trigger migration, payload proven to be id-only
- [ ] `toggleHeart` with weight lookup, conflict→delete, typed refusals
- [ ] Definer function exposing only today's multiplier
- [ ] `use-board-realtime.ts` single channel, debounced, torn down, failure-tolerant
- [ ] Copy Link + toast, with a clipboard-unavailable path
- [ ] Unit tests for weight, refusals, reducer
- [ ] `evidence/verify-heart-clawback.sql` green (special-day heart returns exactly 2)

## Success Criteria
- Liking your own Kudo is refused by the action **and** by RLS.
- Double-clicking the heart cannot produce two rows or a wrong count.
- A heart placed on a special day and removed on an ordinary day returns 2, not 1.
- A new Kudo submitted in a second browser appears in the first without a reload, and its
  sender stays masked if it was anonymous.
- Killing the websocket leaves a working, static board.
- Signed out: the feed is live, the heart button is disabled.

## Risk Assessment
| Risk | Mitigation |
|------|-----------|
| **Widening `kudos` RLS to make realtime work leaks every anonymous sender** | Explicitly forbidden; masked broadcast carries only an id, and the evidence script asserts it |
| Database broadcast unavailable in this Supabase version | Step 1 verifies before building; documented polling fallback |
| Realtime storm on event day | Debounce + capped prepend buffer |
| Optimistic count drifts from the truth | Server returns the authoritative `heartCount`; client adopts it |
| Clipboard API unavailable | Explicit guard and a visible failure |

## Security Considerations
- The anonymity guarantee is enforced in three places and must survive all three here:
  the `kudos` RLS policy (untouched), `kudos_feed`'s masking (unchanged), and the broadcast
  payload (id only).
- `heart_special_days` stays unreadable to clients; only a narrow definer function
  returning a single integer is granted.
- `toggleHeart` derives the actor from the session — a client-supplied `profileId` is
  exactly the forgery RLS exists to stop, so the action must not accept one.

## Next Steps
Phase 09 adds the i18n bundle and assembles the route.
