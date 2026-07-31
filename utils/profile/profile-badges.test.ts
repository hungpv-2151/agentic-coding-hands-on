import { describe, expect, it } from "vitest";
import { PROFILE_BADGE_SLUGS } from "@/types/profile";
import { profileBadgeSlots } from "./profile-badges";

/**
 * The badge row's mapping, tested against a table of inputs rather than a database —
 * which is what `profileBadgeSlots` being pure buys.
 *
 * Note what is NOT asserted here: that every badge is grey. That is today's DATA
 * (the Secret Box is deferred, so nothing unlocks anything), not this function's
 * behaviour. A test pinning six grey circles would have to be rewritten the day
 * prizes land, and would have been asserting the deferral rather than the mapping.
 */

describe("profileBadgeSlots", () => {
  it("always returns the six design slots", () => {
    expect(profileBadgeSlots().map((slot) => slot.slug)).toEqual([...PROFILE_BADGE_SLUGS]);
  });

  it("locks every slot when nothing is unlocked — today's state", () => {
    expect(profileBadgeSlots([]).every((slot) => !slot.unlocked)).toBe(true);
  });

  it("defaults to nothing unlocked when called with no argument", () => {
    expect(profileBadgeSlots()).toEqual(profileBadgeSlots([]));
  });

  it("unlocks exactly the slugs it is given", () => {
    const slots = profileBadgeSlots(["stay-gold", "root-further"]);

    expect(slots.filter((slot) => slot.unlocked).map((slot) => slot.slug)).toEqual([
      "stay-gold",
      "root-further",
    ]);
  });

  it("keeps the design's order regardless of the order unlocked slugs arrive in", () => {
    // The six circles have fixed positions in the layout, so unlocking one must not
    // move it. Passing them back-to-front is the cheapest way to catch a mapping that
    // built its output from `unlockedSlugs` instead.
    const reversed = [...PROFILE_BADGE_SLUGS].reverse();

    expect(profileBadgeSlots(reversed).map((slot) => slot.slug)).toEqual([
      ...PROFILE_BADGE_SLUGS,
    ]);
  });

  it("ignores a slug that is not one of the six", () => {
    // An unknown slug would render as a seventh circle with no artwork. Dropping it
    // keeps the row six wide even if a future award pipeline sends something stale.
    const slots = profileBadgeSlots(["stay-gold", "not-a-badge"]);

    expect(slots).toHaveLength(PROFILE_BADGE_SLUGS.length);
    expect(slots.some((slot) => slot.slug === "not-a-badge")).toBe(false);
  });

  it("tolerates a duplicated slug", () => {
    const slots = profileBadgeSlots(["revival", "revival"]);

    expect(slots.filter((slot) => slot.unlocked)).toHaveLength(1);
  });

  it("returns a fresh array each call, so a caller cannot mutate the next one", () => {
    const first = profileBadgeSlots();
    first[0].unlocked = true;

    expect(profileBadgeSlots()[0].unlocked).toBe(false);
  });
});
