import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

/**
 * The `next/image` remote-host allowlist, pinned.
 *
 * This exists because of a real crash, not for coverage. `next/image` throws
 * "Invalid src prop … hostname lh3.googleusercontent.com is not configured" for any
 * external host missing from `images.remotePatterns`, and sign-in is Google-only — so an
 * empty or narrowed allowlist takes out every avatar on four surfaces at once (the
 * profile hero, the Kudo card person, the highlight carousel, the sidebar leaderboard).
 * Nothing else in the suite would notice: `vitest.setup.ts` stubs `next/image` with a
 * plain `<img>`, so every component renders happily with a host the real optimizer
 * rejects. That gap is exactly why this file is here rather than a component test.
 *
 * The negative cases matter as much as the positive one. `*.googleusercontent.com` looks
 * tighter than `**.googleusercontent.com` and is NOT: Next matches `hostname` with
 * `picomatch.makeRe()` and passes no separator option
 * (`node_modules/next/dist/shared/lib/match-remote-pattern.js`), and picomatch treats
 * `.` as an ordinary character — so `*` spans dots and admits any depth of subdomain.
 * Since `googleusercontent.com` also fronts arbitrary user-uploaded content, a wildcard
 * would point the image optimizer at attacker-chooseable URLs. Hence exact hostnames,
 * and hence a test that fails if someone "simplifies" them back to a wildcard.
 *
 * Lives beside `profile-locale-parity.test.ts` and `kudos-board-locale-parity.test.ts`
 * — the other project-wide invariant checks — because `vitest.config.ts` only collects
 * tests under `{app,components,utils,types,styles}/`, so a root-level file would never
 * run.
 */

const patterns = nextConfig.images?.remotePatterns ?? [];

/** The object form is what this config uses; a URL entry has no `hostname` to read. */
const objectPatterns = patterns.filter(
  (p): p is Extract<typeof p, { hostname: string }> =>
    typeof p === "object" && p !== null && "hostname" in p,
);

function hostAllowed(hostname: string): boolean {
  return objectPatterns.some((p) => p.hostname === hostname);
}

describe("next/image remote host allowlist", () => {
  it("is configured at all", () => {
    expect(objectPatterns.length).toBeGreaterThan(0);
  });

  it("allows the Google avatar host from the reported crash", () => {
    expect(hostAllowed("lh3.googleusercontent.com")).toBe(true);
  });

  it.each(["lh1", "lh2", "lh3", "lh4", "lh5", "lh6"])(
    "allows the %s shard, so a shard rotation cannot break every avatar",
    (shard) => {
      expect(hostAllowed(`${shard}.googleusercontent.com`)).toBe(true);
    },
  );

  it("uses EXACT hostnames — a wildcard is not the narrowing it appears to be", () => {
    for (const pattern of objectPatterns) {
      expect(pattern.hostname).not.toContain("*");
    }
  });

  it("does not admit the apex or an arbitrary subdomain of googleusercontent.com", () => {
    expect(hostAllowed("googleusercontent.com")).toBe(false);
    expect(hostAllowed("anything.googleusercontent.com")).toBe(false);
    expect(hostAllowed("a.b.googleusercontent.com")).toBe(false);
  });

  it("admits no unrelated host", () => {
    expect(hostAllowed("evil.example.com")).toBe(false);
  });

  it("restricts every pattern to https, with no port and no query string", () => {
    // `search: ""` forbids a query string: Google carries avatar sizing in the PATH
    // (`…=s96-c`), so this costs nothing and keeps the optimizer off parameterised URLs.
    for (const pattern of objectPatterns) {
      expect(pattern.protocol).toBe("https");
      expect(pattern.port).toBe("");
      expect(pattern.search).toBe("");
    }
  });
});
