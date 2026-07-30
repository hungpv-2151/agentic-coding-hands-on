import { describe, it, expect } from "vitest";
import { homeMessages, awardsMessages, LOCALES } from "@/utils/i18n";
import { AWARD_SLUGS } from "@/types/awards";

// The homepage award grid carries a one-line summary per award; the awards page
// carries the full description. They are separate copy, but they must describe
// the SAME award under the same slug.
//
// Three of the six homepage summaries were originally identical (Best Manager's
// text was repeated under signature-2025-creator and mvp — faithfully copied
// from the Figma design, which contains that duplication). Fixing it by
// find-and-replace silently shifted the assignments by one, because the string
// being replaced occurred three times. Distinctness alone did NOT catch that.
// These tests assert per-slug identity, which does.

describe("homepage award summaries", () => {
  it.each(LOCALES)("%s covers exactly the six frozen slugs, in order", (locale) => {
    const slugs = homeMessages[locale].awards.cards.map((c) => c.slug);
    expect(slugs).toEqual([...AWARD_SLUGS]);
  });

  it.each(LOCALES)("%s gives every award its own distinct summary", (locale) => {
    const descriptions = homeMessages[locale].awards.cards.map((c) => c.description);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  // The anti-shift assertion: each summary must be *about its own award*. A
  // rotated assignment keeps every value distinct, so it is only detectable by
  // tying the summary back to something award-specific.
  const SUMMARY_MUST_MENTION: Record<string, { vi: RegExp; en: RegExp }> = {
    "top-talent": { vi: /cá nhân xuất sắc/i, en: /top individuals/i },
    "top-project": { vi: /dự án/i, en: /projects/i },
    "top-project-leader": { vi: /truyền cảm hứng/i, en: /inspiring leaders/i },
    "best-manager": { vi: /quản lý/i, en: /managers/i },
    "signature-2025-creator": { vi: /tinh thần đặc trưng/i, en: /defining spirit/i },
    "mvp": { vi: /xuất sắc nhất năm/i, en: /most outstanding individual/i },
  };

  it.each(LOCALES)("%s summaries each describe their own award", (locale) => {
    const bySlug = Object.fromEntries(
      homeMessages[locale].awards.cards.map((c) => [c.slug, c.description]),
    );
    for (const slug of AWARD_SLUGS) {
      expect(bySlug[slug]).toMatch(SUMMARY_MUST_MENTION[slug][locale]);
    }
  });

  it.each(LOCALES)("%s titles agree with the awards-page bundle", (locale) => {
    const homeTitles = Object.fromEntries(
      homeMessages[locale].awards.cards.map((c) => [c.slug, c.title]),
    );
    for (const award of awardsMessages[locale].awards) {
      expect(homeTitles[award.slug]).toBe(award.title);
    }
  });

  it.each(LOCALES)("%s summaries stay short enough for the two-line card", (locale) => {
    // The design gives the summary a fixed 48px box (two 24px lines) in a 336px
    // column. Well over ~90 characters starts to clip.
    for (const card of homeMessages[locale].awards.cards) {
      expect(card.description.length).toBeLessThanOrEqual(90);
    }
  });
});
