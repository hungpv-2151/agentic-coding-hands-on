import { describe, it, expect } from "vitest";
import { kudosMessages, LOCALES } from "@/utils/i18n";
import { KUDO_ERROR_KEYS } from "@/utils/kudos/validate-kudo-input";

/**
 * The Kudo modal is the first surface in this repo where the SERVER decides
 * what error the user sees. `submitKudo` returns an error *key*, not a
 * sentence, so it never has to know the caller's locale — which means a key
 * present in the validator but missing from a bundle renders as nothing at all.
 *
 * These tests are what stop that shipping: every key the server can emit must
 * resolve in both bundles, and the two bundles must stay structurally identical.
 */

/** Keys the Server Action can return that are not produced by the validator. */
const SERVER_ONLY_ERROR_KEYS = [
  "recipientNotFound",
  "recipientIsSelf",
  "imagesNotOwned",
  "imageInvalidType",
  "imageTooLarge",
  "imageUploadFailed",
  "unauthenticated",
  "submitFailed",
] as const;

function flattenKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [prefix];

  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("kudos locale bundles", () => {
  it("vi and en carry exactly the same keys", () => {
    const vi = flattenKeys(kudosMessages.vi).sort();
    const en = flattenKeys(kudosMessages.en).sort();

    expect(en).toEqual(vi);
  });

  it.each(LOCALES)("%s has no blank strings", (locale) => {
    const blanks = flattenKeys(kudosMessages[locale]).filter((path) => {
      const value = path
        .split(".")
        .reduce<unknown>((acc, key) => (acc as Record<string, unknown>)?.[key], kudosMessages[locale]);
      return typeof value !== "string" || value.trim() === "";
    });

    expect(blanks).toEqual([]);
  });

  it.each(LOCALES)("%s resolves every validator error key", (locale) => {
    const missing = Object.values(KUDO_ERROR_KEYS).filter(
      (key) => !kudosMessages[locale].errors[key],
    );

    expect(missing).toEqual([]);
  });

  it.each(LOCALES)("%s resolves every server-only error key", (locale) => {
    const missing = SERVER_ONLY_ERROR_KEYS.filter(
      (key) => !kudosMessages[locale].errors[key],
    );

    expect(missing).toEqual([]);
  });

  it("keeps the Vietnamese copy from the design verbatim", () => {
    // These four strings are transcribed from Figma node 520:11602. If a future
    // edit "improves" them, the modal stops matching the approved design.
    expect(kudosMessages.vi.modalTitle).toBe("Gửi lời cám ơn và ghi nhận đến đồng đội");
    expect(kudosMessages.vi.recipient.placeholder).toBe("Tìm kiếm");
    expect(kudosMessages.vi.editor.placeholder).toBe(
      "Hãy gửi gắm lời cám ơn và ghi nhận đến đồng đội tại đây nhé!",
    );
    expect(kudosMessages.vi.title.placeholder).toBe("Dành tặng một danh hiệu cho đồng đội");
  });
});
