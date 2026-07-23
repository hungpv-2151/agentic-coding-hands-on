// Pre-launch gate helpers. The event's start instant comes from the single
// env var NEXT_PUBLIC_LAUNCH_AT (an absolute ISO-8601 instant, e.g.
// "2026-07-25T09:00:00+07:00"). These are pure functions with no shared
// mutable state, so they are safe to import from both proxy.ts (server-side
// gating) and the /prelaunch page under Next.js's Proxy runtime model.

export type LaunchStatus = "unset" | "before" | "after";

/** Route that shows the countdown while the event has not started. */
export const LAUNCH_PATH = "/prelaunch";
/**
 * Where users land once the site opens. The prelaunch gate retires to the
 * public homepage (not /todo) — see plans/260722-1418-homepage-saa.
 */
export const POST_LAUNCH_PATH = "/";

/**
 * Parse the configured site-open instant (NEXT_PUBLIC_LAUNCH_AT).
 * Returns null when the var is missing or not a valid datetime.
 */
export function getLaunchAt(): Date | null {
  return parseInstant(process.env.NEXT_PUBLIC_LAUNCH_AT);
}

/**
 * Parse the homepage ceremony instant (NEXT_PUBLIC_EVENT_AT). This is a
 * SEPARATE moment from the gate instant above: the site opens at LAUNCH_AT,
 * and the homepage hero counts down to EVENT_AT (the awards ceremony).
 * Returns null when the var is missing or not a valid datetime.
 */
export function getEventAt(): Date | null {
  return parseInstant(process.env.NEXT_PUBLIC_EVENT_AT);
}

function parseInstant(raw: string | undefined): Date | null {
  if (!raw) return null;
  const at = new Date(raw);
  return Number.isNaN(at.getTime()) ? null : at;
}

/**
 * Resolve the gate status relative to `now`:
 * - "unset"  → no valid NEXT_PUBLIC_LAUNCH_AT (callers render the 403 fallback)
 * - "before" → event has not started yet (show countdown)
 * - "after"  → event is live (prelaunch retired)
 */
export function getLaunchStatus(now: Date = new Date()): LaunchStatus {
  const at = getLaunchAt();
  if (!at) return "unset";
  return now.getTime() < at.getTime() ? "before" : "after";
}
