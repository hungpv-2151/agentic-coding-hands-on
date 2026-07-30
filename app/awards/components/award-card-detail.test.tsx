import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { AwardCardDetail } from "./award-card-detail";
import { awardsMessages } from "@/utils/i18n";
import { AWARD_SLUGS } from "@/types/awards";
import type { AwardDetail } from "@/types/awards";

// Rendered against the real locale bundle rather than invented fixtures — the
// point of these tests is that the shipped copy reaches the screen intact.
const VI = awardsMessages.vi;
const bySlug = Object.fromEntries(VI.awards.map((a) => [a.slug, a])) as Record<
  string,
  AwardDetail
>;

function renderCard(award: AwardDetail, overrides = {}) {
  return render(
    <AwardCardDetail
      award={award}
      quantityLabel={VI.quantityLabel}
      prizeLabel={VI.prizeLabel}
      prizeSeparatorLabel={VI.orSeparator}
      {...overrides}
    />,
  );
}

afterEach(cleanup);

describe("AwardCardDetail", () => {
  // The homepage links /awards#${slug}; without these ids those links dead-end.
  it.each(AWARD_SLUGS)("anchors the card with id=%s", (slug) => {
    const { container } = renderCard(bySlug[slug]);
    expect(container.querySelector(`article#${CSS.escape(slug)}`)).not.toBeNull();
  });

  it("renders the title as a heading", () => {
    renderCard(bySlug["best-manager"]);
    expect(screen.getByRole("heading", { name: "Best Manager" })).toBeInTheDocument();
  });

  it("renders every description paragraph", () => {
    const mvp = bySlug["mvp"];
    expect(mvp.description.length).toBeGreaterThan(1); // guards the fixture itself
    const { container } = renderCard(mvp);
    const paragraphs = [...container.querySelectorAll("p")].map((p) => p.textContent);
    mvp.description.forEach((text) => expect(paragraphs).toContain(text));
  });

  it("renders the quantity label, value and unit", () => {
    renderCard(bySlug["top-project"]);
    expect(screen.getByText("Số lượng giải thưởng:")).toBeInTheDocument();
    expect(screen.getByText("02")).toBeInTheDocument();
    expect(screen.getByText("Tập thể")).toBeInTheDocument();
  });

  it("renders a single prize block with its note", () => {
    renderCard(bySlug["top-talent"]);
    expect(screen.getAllByText("Giá trị giải thưởng:")).toHaveLength(1);
    expect(screen.getByText("7.000.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText("cho mỗi giải thưởng")).toBeInTheDocument();
  });

  it("omits the note for awards that have none", () => {
    // Best Manager and MVP carry no qualifier in the design.
    renderCard(bySlug["best-manager"]);
    expect(screen.getByText("10.000.000 VNĐ")).toBeInTheDocument();
    expect(screen.queryByText("cho mỗi giải thưởng")).not.toBeInTheDocument();
  });

  it("renders both prize tiers and the separator for Signature", () => {
    const signature = bySlug["signature-2025-creator"];
    expect(signature.prizes).toHaveLength(2);
    renderCard(signature);
    expect(screen.getAllByText("Giá trị giải thưởng:")).toHaveLength(2);
    expect(screen.getByText("5.000.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText("8.000.000 VNĐ")).toBeInTheDocument();
    expect(screen.getByText("cho giải cá nhân")).toBeInTheDocument();
    expect(screen.getByText("cho giải tập thể")).toBeInTheDocument();
    expect(screen.getByText("Hoặc")).toBeInTheDocument();
  });

  it("shows no separator when there is only one prize tier", () => {
    renderCard(bySlug["mvp"]);
    expect(screen.queryByText("Hoặc")).not.toBeInTheDocument();
  });

  it("flips the ring to the right only when asked", () => {
    const { container: left } = renderCard(bySlug["top-talent"], { imageSide: "left" });
    expect(left.querySelector(".lg\\:flex-row-reverse")).toBeNull();
    cleanup();
    const { container: right } = renderCard(bySlug["top-talent"], { imageSide: "right" });
    expect(right.querySelector(".lg\\:flex-row-reverse")).not.toBeNull();
  });

  it("drops the trailing rule when showDivider is false", () => {
    const { container: withRule } = renderCard(bySlug["mvp"], { showDivider: true });
    const withCount = withRule.querySelectorAll(".bg-divider").length;
    cleanup();
    const { container: without } = renderCard(bySlug["mvp"], { showDivider: false });
    expect(without.querySelectorAll(".bg-divider").length).toBe(withCount - 1);
  });

  it("renders the award-name graphic as decorative, not as a second name", () => {
    // The <h2> already carries the award name; naming this raster too would
    // announce every title twice per card to a screen reader.
    const { container } = renderCard(bySlug["top-project-leader"]);
    const named = container.querySelector('img[src*="award-name-top-project-leader"]');
    expect(named).not.toBeNull();
    expect(named).toHaveAttribute("alt", "");
    expect(screen.queryAllByAltText("Top Project Leader")).toHaveLength(0);
    // …and the name is still reachable, via the heading.
    expect(screen.getByRole("heading", { name: "Top Project Leader" })).toBeInTheDocument();
  });

  it("renders without a name graphic for an unrecognised slug", () => {
    // Defensive: a slug outside AWARD_SLUGS must not blow up the card.
    const unknown = { ...bySlug["mvp"], slug: "not-an-award" } as unknown as AwardDetail;
    const { container } = renderCard(unknown);
    expect(container.querySelector("article#not-an-award")).not.toBeNull();
    expect(screen.queryByAltText(unknown.title)).not.toBeInTheDocument();
  });

  it("offsets the anchor so the sticky nav cannot cover it", () => {
    const { container } = renderCard(bySlug["top-talent"]);
    const article = container.querySelector("article")!;
    expect(article.className).toContain("scroll-mt-[120px]");
    expect(article.className).toContain("lg:scroll-mt-[72px]");
  });
});
