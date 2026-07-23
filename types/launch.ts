// Shared type for the pre-launch gate (utils/launch.ts, proxy.ts,
// app/prelaunch/page.tsx).

/**
 * - "unset"  — no valid NEXT_PUBLIC_LAUNCH_AT (callers render the 403 fallback)
 * - "before" — event has not started yet (show countdown)
 * - "after"  — event is live (prelaunch retired)
 */
export type LaunchStatus = "unset" | "before" | "after";
