import { describe, expect, it } from "vitest";
import { profileMessages, kudosBoardMessages, LOCALES } from "@/utils/i18n";

/**
 * The profile bundle's keys, asserted rather than trusted.
 *
 * `ProfileMessages` is all plain strings, so — unlike the awards and board bundles —
 * `utils/i18n.ts` needs no cast to load it. That makes these tests MORE important
 * rather than less: a key missing from one locale is a type error in neither bundle
 * and renders as literally nothing on the page, and nobody notices until someone
 * switches language.
 *
 * Same shape as `utils/kudos-board-locale-parity.test.ts`, deliberately — a second
 * way of checking locale parity would be a second thing to keep right.
 */

function flattenKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [prefix];

  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("profile locale bundles", () => {
  it("vi and en carry exactly the same keys", () => {
    const vi = flattenKeys(profileMessages.vi).sort();
    const en = flattenKeys(profileMessages.en).sort();

    expect(en).toEqual(vi);
  });

  it.each(LOCALES)("%s has no empty strings", (locale) => {
    const bundle = profileMessages[locale] as unknown as Record<string, unknown>;
    const empties = flattenKeys(bundle).filter((path) => {
      const value = path
        .split(".")
        .reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], bundle);
      return typeof value === "string" && value.trim() === "";
    });

    expect(empties).toEqual([]);
  });

  it.each(LOCALES)("%s keeps the {count} placeholder in both direction labels", (locale) => {
    // The dropdown prints "Đã nhận (12)" by interpolation. A translation that drops
    // the placeholder shows a label with no number — which on this page is exactly
    // the information the label exists to carry.
    expect(profileMessages[locale].directions.received).toContain("{count}");
    expect(profileMessages[locale].directions.sent).toContain("{count}");
  });

  it.each(LOCALES)("%s keeps the {name} placeholder in the write-bar prompt", (locale) => {
    // The bar addresses the Sunner being thanked by name. Without the substitution it
    // reads as generic boilerplate on a page that is entirely about one person.
    expect(profileMessages[locale].writeBar.placeholder).toContain("{name}");
  });

  it("keeps the two badge-row headings distinct", () => {
    // The design writes the first-person "Bộ sưu tập icon của tôi", which is wrong
    // above someone else's badges. If a translator collapses the two, one of the
    // route's two faces silently gets the wrong possessive.
    for (const locale of LOCALES) {
      const { headingOwn, headingOther } = profileMessages[locale].badges;
      expect(headingOwn).not.toBe(headingOther);
    }
  });

  it("keeps the two empty states distinct per direction", () => {
    // "No Kudos yet" and "you have not sent any" are different facts. One string for
    // both would tell a Sunner with a full Received list that they have no Kudos.
    for (const locale of LOCALES) {
      const { emptyReceived, emptySent } = profileMessages[locale].feed;
      expect(emptyReceived).not.toBe(emptySent);
    }
  });

  it("keeps the Vietnamese received-empty wording identical to the board's", () => {
    // The board's "Hiện tại chưa có Kudos nào." is pinned verbatim by MoMorph test
    // cases 926d92a5 / d662780b. The same sentence about the same absence should not
    // be phrased two ways in one product.
    expect(profileMessages.vi.feed.emptyReceived).toBe(
      kudosBoardMessages.vi.allKudos.empty,
    );
  });

  it("reuses the board's stat-row wording verbatim", () => {
    // The profile stats card and the board sidebar render the SAME five counters with
    // the same second-person labels. They are separate bundles by design — the board
    // is shipped copy on a live route — but the sentences must not drift apart.
    for (const locale of LOCALES) {
      const profile = profileMessages[locale].stats;
      const sidebar = kudosBoardMessages[locale].sidebar;

      expect(profile.kudosReceived).toBe(sidebar.kudosReceived);
      expect(profile.kudosSent).toBe(sidebar.kudosSent);
      expect(profile.heartsReceived).toBe(sidebar.heartsReceived);
      expect(profile.secretBoxesOpened).toBe(sidebar.secretBoxesOpened);
      expect(profile.secretBoxesUnopened).toBe(sidebar.secretBoxesUnopened);
      expect(profile.openSecretBox).toBe(sidebar.openSecretBox);
    }
  });
});
