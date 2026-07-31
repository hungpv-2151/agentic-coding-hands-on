import { describe, expect, it } from "vitest";
import { kudosBoardMessages, LOCALES } from "@/utils/i18n";

/**
 * The Live Board carries far more copy than any surface before it — five sections,
 * a dozen empty and loading states, three toasts. A key present in one bundle and
 * missing from the other renders as literally nothing on a projected screen, and
 * nobody notices until the event.
 *
 * `kudosBoardMessages` is cast in `utils/i18n.ts` because imported JSON widens its
 * string literals. These tests are what make that cast honest.
 */

function flattenKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [prefix];

  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("kudos board locale bundles", () => {
  it("vi and en carry exactly the same keys", () => {
    const vi = flattenKeys(kudosBoardMessages.vi).sort();
    const en = flattenKeys(kudosBoardMessages.en).sort();

    expect(en).toEqual(vi);
  });

  it.each(LOCALES)("%s has no empty strings", (locale) => {
    const bundle = kudosBoardMessages[locale] as unknown as Record<string, unknown>;
    const empties = flattenKeys(bundle).filter((path) => {
      const value = path
        .split(".")
        .reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], bundle);
      return typeof value === "string" && value.trim() === "";
    });

    expect(empties).toEqual([]);
  });

  it.each(LOCALES)("%s keeps the {count} placeholder where the UI interpolates", (locale) => {
    // Two strings are formatted rather than printed. A translation that drops the
    // placeholder silently shows a sentence with no number in it.
    expect(kudosBoardMessages[locale].live.newKudos).toContain("{count}");
    expect(kudosBoardMessages[locale].spotlight.truncated).toContain("{count}");
  });

  it("keeps the Vietnamese empty-state wording the test cases pin verbatim", () => {
    // Test cases 926d92a5 and d662780b quote these strings exactly. They are
    // assertions in the MoMorph suite, not paraphrasable copy.
    expect(kudosBoardMessages.vi.allKudos.empty).toBe("Hiện tại chưa có Kudos nào.");
    expect(kudosBoardMessages.vi.highlight.empty).toBe("Hiện tại chưa có Kudos nào.");
    expect(kudosBoardMessages.vi.sidebar.leaderboardEmpty).toBe("Chưa có dữ liệu");
  });

  it("keeps the copy-link toast identical in both locales", () => {
    // Test case 0adfd7ce specifies this string in English for both locales — it is
    // the design's wording, not a translatable sentence.
    expect(kudosBoardMessages.vi.card.copiedToast).toBe("Link copied — ready to share!");
    expect(kudosBoardMessages.en.card.copiedToast).toBe("Link copied — ready to share!");
  });

  it("keeps the write-bar placeholder the test cases pin verbatim", () => {
    // Test cases 0578e8ef / b35d40c1.
    expect(kudosBoardMessages.vi.hero.writePlaceholder).toBe(
      "Hôm nay, bạn muốn gửi lời cảm ơn và ghi nhận đến ai?",
    );
  });

  it("carries the full three-tier hoa-thị tooltip in both locales", () => {
    // Spec B.3.2 describes all three tiers. A tooltip that stops after the first
    // is a truncation, not a translation.
    for (const locale of LOCALES) {
      const tooltip = kudosBoardMessages[locale].card.hoaThiTooltip;
      expect(tooltip.length).toBeGreaterThan(120);
      expect(tooltip).toMatch(/10/);
      expect(tooltip).toMatch(/20/);
      expect(tooltip).toMatch(/50/);
    }
  });
});
