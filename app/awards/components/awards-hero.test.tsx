import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { AwardsHero } from "./awards-hero";
import { awardsMessages } from "@/utils/i18n";

// The hero owns the page's only <h1>, so heading level is asserted rather than
// just text presence — a demotion to <h2> would leave /awards with no top-level
// heading and is exactly the kind of regression a text-only query would miss.

afterEach(cleanup);

describe("AwardsHero", () => {
  it("renders the title as the level-1 heading", () => {
    render(<AwardsHero caption="Sun* Annual Awards 2025" title="Hệ thống giải thưởng SAA 2025" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("Hệ thống giải thưởng SAA 2025");
  });

  it("renders exactly one heading, at level 1", () => {
    const { container } = render(<AwardsHero />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    expect(container.querySelectorAll("h2, h3, h4, h5, h6")).toHaveLength(0);
  });

  it("renders the caption above the heading", () => {
    const { container } = render(<AwardsHero caption="Sun* Annual Awards 2025" title="T" />);
    const caption = screen.getByText("Sun* Annual Awards 2025");
    const h1 = screen.getByRole("heading", { level: 1 });
    // Node.compareDocumentPosition: FOLLOWING === caption precedes the heading.
    expect(caption.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container).toBeTruthy();
  });

  it("falls back to the Vietnamese design strings when given no props", () => {
    render(<AwardsHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Hệ thống giải thưởng SAA 2025",
    );
    expect(screen.getByText("Sun* Annual Awards 2025")).toBeInTheDocument();
  });

  it.each(["vi", "en"] as const)("renders the %s bundle's caption and heading", (locale) => {
    const t = awardsMessages[locale];
    render(<AwardsHero caption={t.caption} title={t.heading} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(t.heading);
    expect(screen.getByText(t.caption)).toBeInTheDocument();
  });

  it("names the Root Further logo but leaves the keyvisual decorative", () => {
    const { container } = render(<AwardsHero />);
    expect(screen.getByAltText("Root Further")).toHaveAttribute(
      "src",
      expect.stringContaining("root-further-logo"),
    );
    // The backdrop carries no information a caption could add, so alt="" keeps
    // it out of the accessibility tree instead of announcing a filename.
    const decorative = container.querySelectorAll('img[alt=""]');
    expect(decorative).toHaveLength(1);
    expect(decorative[0]).toHaveAttribute("src", expect.stringContaining("hero-keyvisual-bg"));
  });

  it("pulls the backdrop up behind the h-20 site header", () => {
    // The artwork is full-bleed and must start above the header, not below it;
    // -top-20 mirrors the header's h-20. A drift here reopens the seam.
    const { container } = render(<AwardsHero />);
    const backdrop = container.querySelector('img[alt=""]')!.parentElement!;
    expect(backdrop.className).toContain("-top-20");
    expect(backdrop.className).toContain("pointer-events-none");
  });

  it("renders the caption/heading divider rule", () => {
    const { container } = render(<AwardsHero />);
    expect(container.querySelectorAll(".bg-divider")).toHaveLength(1);
  });
});
