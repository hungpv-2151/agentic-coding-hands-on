import { describe, it, expect } from "vitest";
import { awardsMessages, LOCALES } from "@/utils/i18n";
import { AWARD_SLUGS } from "@/types/awards";

// `utils/i18n.ts` narrows the imported awards JSON to `AwardsMessages` with a
// cast, because TypeScript widens string literals in JSON imports and so cannot
// prove `slug` belongs to the `AwardSlug` union. These tests are what make that
// cast honest: they check at runtime what the compiler was asked to assume.
//
// They also guard the contract the homepage depends on — award cards there link
// to `/awards#${slug}` (app/(home)/components/awards-section.tsx), so a renamed
// or reordered slug silently breaks those deep links.

describe("awards locale bundles", () => {
  it.each(LOCALES)("%s carries exactly the six frozen slugs, in order", (locale) => {
    const slugs = awardsMessages[locale].awards.map((a) => a.slug);
    expect(slugs).toEqual([...AWARD_SLUGS]);
  });

  it("vi and en describe the same awards with the same structure", () => {
    const vi = awardsMessages.vi.awards;
    const en = awardsMessages.en.awards;

    expect(en).toHaveLength(vi.length);

    vi.forEach((viAward, i) => {
      const enAward = en[i];
      // Slugs are structural keys, not prose — they must not be translated.
      expect(enAward.slug).toBe(viAward.slug);
      expect(enAward.description).toHaveLength(viAward.description.length);
      expect(enAward.prizes).toHaveLength(viAward.prizes.length);
      // A prize note present in one locale must be present in the other,
      // otherwise one language silently loses the "per award" qualifier.
      viAward.prizes.forEach((prize, p) => {
        expect(enAward.prizes[p].note === undefined).toBe(prize.note === undefined);
      });
    });
  });

  it.each(LOCALES)("%s has no blank strings", (locale) => {
    const t = awardsMessages[locale];
    const scalars = [t.caption, t.heading, t.quantityLabel, t.prizeLabel, t.orSeparator];
    scalars.forEach((s) => expect(s.trim()).not.toBe(""));

    t.awards.forEach((award) => {
      expect(award.title.trim()).not.toBe("");
      expect(award.description.length).toBeGreaterThan(0);
      award.description.forEach((p) => expect(p.trim()).not.toBe(""));
      expect(award.quantity.value.trim()).not.toBe("");
      expect(award.quantity.unit.trim()).not.toBe("");
      expect(award.prizes.length).toBeGreaterThan(0);
      award.prizes.forEach((prize) => expect(prize.value.trim()).not.toBe(""));
    });
  });

  // Guards against the extraction trap on this Figma frame: four of the six
  // card instances report the master component's default text ("Top Talent",
  // 10 / "Đơn vị", 7.000.000 VNĐ) via query_by_type, so a copy pass that read
  // layer names instead of instance overrides would duplicate Top Talent six
  // times. Distinct titles and descriptions prove real per-card content.
  it.each(LOCALES)("%s has distinct title and description per award", (locale) => {
    const awards = awardsMessages[locale].awards;
    expect(new Set(awards.map((a) => a.title)).size).toBe(awards.length);
    expect(new Set(awards.map((a) => a.description.join(" "))).size).toBe(awards.length);
  });

  it("carries the prize figures shown in the design", () => {
    const byslug = Object.fromEntries(awardsMessages.vi.awards.map((a) => [a.slug, a]));

    expect(byslug["top-talent"].quantity).toEqual({ value: "10", unit: "Cá nhân" });
    expect(byslug["top-talent"].prizes[0].value).toBe("7.000.000 VNĐ");

    expect(byslug["top-project"].quantity).toEqual({ value: "02", unit: "Tập thể" });
    expect(byslug["top-project"].prizes[0].value).toBe("15.000.000 VNĐ");

    expect(byslug["top-project-leader"].quantity).toEqual({ value: "03", unit: "Cá nhân" });
    expect(byslug["top-project-leader"].prizes[0].value).toBe("7.000.000 VNĐ");

    expect(byslug["best-manager"].quantity).toEqual({ value: "01", unit: "Cá nhân" });
    expect(byslug["best-manager"].prizes[0].value).toBe("10.000.000 VNĐ");

    // The only award with two prize tiers.
    expect(byslug["signature-2025-creator"].prizes.map((p) => p.value)).toEqual([
      "5.000.000 VNĐ",
      "8.000.000 VNĐ",
    ]);

    expect(byslug["mvp"].quantity).toEqual({ value: "01", unit: "Cá nhân" });
    expect(byslug["mvp"].prizes[0].value).toBe("15.000.000 VNĐ");
  });
});
