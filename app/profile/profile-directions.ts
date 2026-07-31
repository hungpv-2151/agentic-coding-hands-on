import type { ProfileMessages } from "@/types/i18n";
import type { FilterOption } from "@/types/kudos-board";
import type { ProfileKudosDirection, ProfileView } from "@/types/profile";

/**
 * What the KUDOS direction dropdown offers, and how each option reads.
 *
 * Its own module rather than a few lines inside `profile-screen.tsx` because this is
 * where the feature's central privacy decision actually lives — and a pure function
 * of `(messages, view)` can be asserted directly, without rendering a page, which is
 * what makes that decision cheap to keep true.
 */

/** One option's label, with its count substituted. */
export function directionLabel(
  t: ProfileMessages,
  view: ProfileView,
  direction: ProfileKudosDirection,
): string {
  const count = direction === "sent" ? (view.counts.sent ?? 0) : view.counts.received;
  return t.directions[direction].replace("{count}", String(count));
}

/**
 * The options for the profile being viewed.
 *
 * Another Sunner's profile gets Received ALONE — not a disabled Sent, not a Sent that
 * returns an empty list. `profile_kudos_stats.kudos_sent` counts the Kudos they sent
 * ANONYMOUSLY, which `kudos_feed` will never show, so any Sent surface here either
 * publishes that number or visibly contradicts it. The leak is closed by removing the
 * option rather than by adjusting the count.
 *
 * Keyed on `view.stats`, the same single signal the rest of the page branches on, so
 * "is this me?" is never re-derived a second way. See
 * `plans/260731-1423-profile-page/clarifications.md`.
 */
export function directionOptions(t: ProfileMessages, view: ProfileView): FilterOption[] {
  const received: FilterOption = {
    value: "received",
    label: directionLabel(t, view, "received"),
  };

  if (view.stats === null) return [received];

  return [received, { value: "sent", label: directionLabel(t, view, "sent") }];
}
