# Outcome — Kudos Live Board

What actually happened when [plan.md](./plan.md) was executed: where the implementation departed from the blueprint, and what tempering caught.
Split out of `plan.md` to keep the overview inside its 80-line budget.

## Implementation notes — deviations worth knowing

Recorded because each one differs from what this plan originally specified:

1. **Image paths never reach a client.** Phase 07 left open whether `kudos_feed` should
   expose `image_paths`. It does not: `signed-image-urls.ts` reads the paths AND signs them
   with the service role in one server-only module, so `kudo_images` stays author-only and
   there is no path → `storage.objects.owner` → sender walk to defend against. The view
   carries `image_count` only.
2. **No `export const dynamic = 'force-dynamic'`** on the route, though phase 09 called for
   it. This Next.js version removes that option once Cache Components is enabled, and the
   page is already dynamic by mechanism — it reads `cookies()` and awaits `searchParams`.
   Declaring it would have been a hidden dependency on that feature staying off.
3. **The feed loader resets via `key`, not an effect.** Syncing props into state tripped
   `react-hooks/set-state-in-effect`, and the fix was better than the original: keying on
   the filters discards stale pages on a filter change while a realtime refresh preserves
   the reader's scroll position.
4. **A hydration bug was found and fixed** in `highlight-kudo-card.tsx` — `bodyHtml` was
   rendered inside a `<p>`, and Tiptap output always contains `<p>`. See
   `evidence/browser-verification.md`.
5. **Two files were split** to hold the 200-line rule: `spotlight-cloud.tsx` (273 → 174)
   into `use-spotlight-layout.ts` + `use-canvas-pan-zoom.ts`, and `kudos-board.tsx`
   (306 → ~180) into `use-board-interactions.ts`.
6. **`supabase/seeds/dev/zz-kudos-live-board.sql`** carries a `zz-` prefix on purpose —
   the seed glob is sorted, and it must run after `sunner-roster.sql` or it finds no
   profiles and silently seeds nothing.
7. **Signed-in UI was not browser-verified** — `/login` is Google OAuth only, so there is
   no scriptable local sign-in. The heart rules are proven instead at the RLS layer by
   `verify-heart-clawback.sql`, running as `authenticated`.

## Bugs caught during tempering

All three were real, all three are fixed, and none was cosmetic:

| Severity | Bug | Found by |
|----------|-----|----------|
| HIGH | `highlight-carousel.tsx` kept a stale `currentIndex` across a filter change and indexed past the shortened `items`, throwing a render-time `TypeError` that took the whole board down. Fixed by clamping during render; **two regression tests added and confirmed to fail without the fix**. | `reviewer` |
| MEDIUM | Wheel zoom on the Spotlight canvas was a silent no-op — `preventDefault()` inside a React `onWheel` handler, which React registers as passive. Fixed with a native `{ passive: false }` listener; verified in-browser (`scale` 1 → 1.24, `defaultPrevented: true`). | `reviewer` |
| MEDIUM | Hydration mismatch on every highlight card — `bodyHtml` rendered inside a `<p>`, but Tiptap output contains `<p>`. Invalid nesting made the hydrated DOM diverge from the server string. Fixed to a `<div>`. | browser check |

The `reviewer` independently re-ran both SQL evidence scripts and queried
`information_schema` grants directly rather than reading the migrations — the anonymity
model was confirmed sound against the live database, not merely by inspection.

## Risk sign-off

The evidence gate's risk check fired and **blocked** delivery: this change adds five
database migrations and, more significantly, grants `anon` read access for the first time
in this repository. Both are categories the gate holds for a human.

Signed off by the repository owner on 2026-07-31 after being shown the scope of the
widening and the verification behind it. `evidence/inspection-verdict.json` records the
sign-off (`riskGate.humanSignedOff`), and the gate then returned
`SEALED (hard) — evidence verified`.

Machine-readable stage artifacts, written from measured exit codes rather than asserted
outcomes: `evidence/study-context.json`, `evidence/temper-results.json`,
`evidence/inspection-verdict.json`.
