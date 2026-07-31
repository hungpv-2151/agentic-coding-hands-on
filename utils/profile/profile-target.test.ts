import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Which profile `/profile` resolves to — the function that decides which of the
 * route's two faces renders, and whether it renders at all.
 *
 * Two behaviours here are easy to lose and expensive to lose: a malformed `?id` must
 * be a 404 rather than a 500 (an uncaught `22P02` from Postgres is the default
 * outcome), and a self `?id` must canonicalize (otherwise copying your own profile
 * link shows you a stranger's version of your own page — write bar instead of your
 * stats, no Sent option).
 */

const VIEWER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const getViewerProfileId = vi.fn(async () => VIEWER as string | null);

/** Ids the stubbed `profiles` table knows about. */
let existingIds = new Set<string>([VIEWER, OTHER]);
let profileError: { message: string } | null = null;
/** Every id the stub was actually asked about, so a spec can assert none was. */
const lookups: string[] = [];

vi.mock("@/utils/kudos/board-viewer", () => ({
  getViewerProfileId: () => getViewerProfileId(),
}));

vi.mock("@/utils/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      select: () => ({
        eq: (_column: string, value: string) => {
          lookups.push(value);
          return {
            maybeSingle: async () => ({
              data: profileError
                ? null
                : existingIds.has(value)
                  ? { id: value }
                  : null,
              error: profileError,
            }),
          };
        },
      }),
    }),
  }),
}));

const { getProfileTarget } = await import("./profile-target");

beforeEach(() => {
  existingIds = new Set([VIEWER, OTHER]);
  profileError = null;
  lookups.length = 0;
  getViewerProfileId.mockResolvedValue(VIEWER);
});

describe("getProfileTarget — the self view", () => {
  it("resolves to the caller when no ?id is given", async () => {
    expect(await getProfileTarget({})).toEqual({ profileId: VIEWER, isSelf: true });
  });

  it("needs no database round trip to establish the self view", async () => {
    await getProfileTarget({});

    expect(lookups).toEqual([]);
  });

  it("canonicalizes an ?id naming the caller to the self view", async () => {
    expect(await getProfileTarget({ id: VIEWER })).toEqual({
      profileId: VIEWER,
      isSelf: true,
    });
  });

  it("treats an empty ?id as absent rather than malformed", async () => {
    // `/profile?id=` is what a cleared query string looks like. Showing your own page
    // is the useful answer; a 404 would be technically defensible and useless.
    expect(await getProfileTarget({ id: "" })).toEqual({ profileId: VIEWER, isSelf: true });
    expect(await getProfileTarget({ id: "   " })).toEqual({
      profileId: VIEWER,
      isSelf: true,
    });
  });
});

describe("getProfileTarget — another Sunner", () => {
  it("resolves a known id to the other-profile view", async () => {
    expect(await getProfileTarget({ id: OTHER })).toEqual({
      profileId: OTHER,
      isSelf: false,
    });
  });

  it("tolerates surrounding whitespace on an otherwise valid id", async () => {
    expect(await getProfileTarget({ id: ` ${OTHER} ` })).toEqual({
      profileId: OTHER,
      isSelf: false,
    });
  });

  it("returns null for an id with no profile row", async () => {
    existingIds = new Set([VIEWER]);

    expect(await getProfileTarget({ id: OTHER })).toBeNull();
  });
});

describe("getProfileTarget — refusals that must not reach the database", () => {
  it.each([
    ["not a uuid at all", "banana"],
    ["a SQL fragment", "' or 1=1"],
    ["a numeric id", "42"],
    ["a truncated uuid", "11111111-1111-4111-8111"],
    ["a uuid with a bad version nibble", "11111111-1111-9111-8111-111111111111"],
    ["a uuid with a bad variant nibble", "11111111-1111-4111-c111-111111111111"],
  ])("returns null for %s, without querying", async (_label, id) => {
    // The shape is rejected BEFORE the query. A non-uuid reaching a `uuid` column
    // raises 22P02, and the honest answer to a malformed id is 404 — not a 500 and not
    // a database error surfaced to the reader.
    expect(await getProfileTarget({ id })).toBeNull();
    expect(lookups).toEqual([]);
  });

  it("refuses a repeated ?id rather than picking one", async () => {
    // Next hands `?id=a&id=b` over as an array. Two different ids in one request is not
    // a page anyone asked for, and silently choosing the first hides the mistake.
    expect(await getProfileTarget({ id: [VIEWER, OTHER] })).toBeNull();
    expect(lookups).toEqual([]);
  });

  it("returns null when there is no session", async () => {
    getViewerProfileId.mockResolvedValue(null);

    expect(await getProfileTarget({ id: OTHER })).toBeNull();
  });

  it("returns null rather than throwing when the lookup errors", async () => {
    profileError = { message: "connection reset" };

    expect(await getProfileTarget({ id: OTHER })).toBeNull();
  });
});
