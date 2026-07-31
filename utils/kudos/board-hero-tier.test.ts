import { describe, expect, it } from "vitest";
import { heroTierFor, hoaThiFor } from "./board-hero-tier";
import { HERO_TIER_THRESHOLDS, HOA_THI_THRESHOLDS } from "@/types/kudos-board";

/**
 * The two reputation scales. Worth testing exhaustively at the boundaries because
 * the specs give two different denominators for what looks like one concept, and
 * an off-by-one puts the wrong badge beside somebody's name on a projected screen.
 */

describe("heroTierFor — keyed on DISTINCT SENDERS (Thể lệ panel)", () => {
  it("gives no badge below the first threshold", () => {
    expect(heroTierFor(0)).toBeNull();
  });

  it.each([
    [1, "new-hero"],
    [4, "new-hero"],
    [5, "rising-hero"],
    [9, "rising-hero"],
    [10, "super-hero"],
    [20, "super-hero"],
    [21, "legend-hero"],
    [500, "legend-hero"],
  ])("%i distinct senders → %s", (senders, slug) => {
    expect(heroTierFor(senders)).toBe(slug);
  });

  it("matches the boundaries the locale file states verbatim", () => {
    // locales/vi/home.json: "Có 1-4 người", "Có 5-9 người", "Có 10–20 người",
    // "Có hơn 20 người". If someone edits the thresholds, this is the test that
    // notices the copy no longer describes the behaviour.
    expect(HERO_TIER_THRESHOLDS.map((t) => t.min)).toEqual([1, 5, 10, 21]);
  });

  it("treats nonsense input as no badge rather than throwing", () => {
    expect(heroTierFor(Number.NaN)).toBeNull();
    expect(heroTierFor(-3)).toBeNull();
  });
});

describe("hoaThiFor — keyed on TOTAL KUDOS RECEIVED (spec B.3.2)", () => {
  it.each([
    [0, 0],
    [9, 0],
    [10, 1],
    [19, 1],
    [20, 2],
    [49, 2],
    [50, 3],
    [1000, 3],
  ])("%i kudos received → %i stars", (received, stars) => {
    expect(hoaThiFor(received)).toBe(stars);
  });

  it("uses the 10/20/50 thresholds the spec states", () => {
    expect(HOA_THI_THRESHOLDS).toEqual([10, 20, 50]);
  });

  it("never exceeds three stars", () => {
    expect(hoaThiFor(Number.MAX_SAFE_INTEGER)).toBe(3);
  });

  it("treats nonsense input as no stars rather than throwing", () => {
    expect(hoaThiFor(Number.NaN)).toBe(0);
    expect(hoaThiFor(-1)).toBe(0);
  });
});

describe("the two scales are genuinely independent", () => {
  it("disagrees where the specs say they should", () => {
    // 10 Kudos from 10 different people: Super Hero, but only 1 star.
    expect(heroTierFor(10)).toBe("super-hero");
    expect(hoaThiFor(10)).toBe(1);

    // 50 Kudos from 3 people: 3 stars, but only New Hero.
    expect(heroTierFor(3)).toBe("new-hero");
    expect(hoaThiFor(50)).toBe(3);
  });
});
