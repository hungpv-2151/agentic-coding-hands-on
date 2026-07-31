import { describe, expect, it } from "vitest";
import { decodeFeedCursor, encodeFeedCursor } from "./board-feed-cursor";

/**
 * The cursor is the only thing standing between a live feed and visibly duplicated
 * cards, and it arrives from a query string — which means a user can edit it, a
 * crawler can truncate it, and an old link can outlive a format change. Every one
 * of those should serve page 1, not a 500.
 */

describe("encode/decode round trip", () => {
  it("survives a round trip", () => {
    const cursor = { createdAt: "2026-07-31T03:24:11.482Z", id: "a1b2c3d4-0000-4000-8000-000000000001" };
    expect(decodeFeedCursor(encodeFeedCursor(cursor))).toEqual(cursor);
  });

  it("produces a URL-safe token", () => {
    const encoded = encodeFeedCursor({
      createdAt: "2026-07-31T03:24:11.482Z",
      id: "a1b2c3d4-0000-4000-8000-000000000001",
    });
    // base64url: no +, /, or = to be mangled in a query string.
    expect(encoded).not.toMatch(/[+/=]/);
  });

  it("keeps a uuid intact even though it contains no separator character", () => {
    // The decoder splits on the LAST "|", so a value containing one cannot break it.
    const cursor = { createdAt: "2026-07-31T03:24:11.482Z", id: "weird|id|with|pipes" };
    expect(decodeFeedCursor(encodeFeedCursor(cursor))).toEqual(cursor);
  });
});

describe("decode rejects anything that is not a cursor", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["an empty string", ""],
    ["unencoded junk", "not-a-cursor"],
    ["a truncated token", "MjAyNi0wNy0zMVQwMzoyNDoxMS40ODJa"],
  ])("returns null for %s", (_label, input) => {
    expect(decodeFeedCursor(input as string | null | undefined)).toBeNull();
  });

  it("returns null when the timestamp half is not a date", () => {
    const forged = Buffer.from("definitely-not-a-date|some-id", "utf8").toString("base64url");
    expect(decodeFeedCursor(forged)).toBeNull();
  });

  it("returns null when either half is missing", () => {
    const noId = Buffer.from("2026-07-31T03:24:11.482Z|", "utf8").toString("base64url");
    const noDate = Buffer.from("|some-id", "utf8").toString("base64url");
    expect(decodeFeedCursor(noId)).toBeNull();
    expect(decodeFeedCursor(noDate)).toBeNull();
  });
});
