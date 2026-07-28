# Phase 04 — Verify: tsc + lint + build + tester + reviewer

**Priority:** High · **Status:** complete · **Depends:** 03

The reorganization moved every locale/type/style/import in the app — the build+test gate is what
proves nothing broke. Do not seal until green.

## Steps
1. `npx tsc --noEmit` — zero type errors.
2. `npm run lint` — zero errors (respect existing eslint config; keep the `no-img-element` disables on the flag/chevron `<img>`s).
3. `npm run build` — production build passes (catches RSC boundary + edge-runtime issues in `proxy.ts`).
4. **tester** subagent — run the suite; add/adjust tests for the shared `SiteHeader`/`SiteFooter` variants and `utils/i18n` loaders. No faked passes.
5. Visual parity spot-check (playwright or manual): `/login` and `/` unchanged vs. pre-refactor; homepage language dropdown opens, EN sets cookie + refreshes, homepage body stays VN.
6. **reviewer** subagent — correctness, token-swap fidelity, no `@/lib/*` leftovers, file-size ≤ 200 lines, security (cookie action unchanged).

## Grep gates (must all be empty)
- `grep -rn "@/lib/" app components proxy.ts` → none.
- `grep -rn "\[#" components app/**/*.tsx` → only intentional shadow rgba, no color hexes.
- `grep -rln "= Montserrat(" app components` → none (all via `@/styles/fonts`).

## Todo
- [x] tsc / lint / build green
- [x] tester green (variants + i18n loaders covered)
- [x] visual parity confirmed (login, home, switcher behavior)
- [x] reviewer sign-off
- [x] docs: update `docs/system-architecture.md` folder-layout section (doc-writer)

## Success criteria
tsc + lint + build + tests all green; visual parity confirmed on both pages; reviewer approves; the
three grep gates empty; architecture doc reflects the new root layout.

## Risks
- Hidden runtime-only break the type checker misses → the `npm run build` + visual check are the net.
- Test gaps around locale switching → explicitly cover `getLocale` cookie read + switcher `onChange`.
