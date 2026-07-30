import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { KudosSection } from "./kudos-section";
import { homeMessages } from "@/utils/i18n";

// This block was promoted out of `app/(home)/components/` because `/awards`
// renders the identical panel. Two pages now depend on it and it had no tests,
// so the props contract both of them rely on is pinned here — in particular the
// `\n`-joined badge+description string, which only survives because the
// paragraph sets `whitespace-pre-line`.

afterEach(cleanup);

/** Exactly how both pages compose the description today. */
function descriptionFor(locale: "vi" | "en") {
  const kudos = homeMessages[locale].kudos;
  return `${kudos.badge}\n${kudos.description}`;
}

describe("KudosSection", () => {
  it("renders eyebrow, heading and CTA from props", () => {
    render(
      <KudosSection eyebrow="Phong trào ghi nhận" title="Sun* Kudos" description="d" ctaLabel="Chi tiết" />,
    );
    expect(screen.getByText("Phong trào ghi nhận")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Sun* Kudos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Chi tiết/ })).toBeInTheDocument();
  });

  it("links the CTA to /kudos by default", () => {
    render(<KudosSection ctaLabel="Chi tiết" />);
    expect(screen.getByRole("link", { name: /Chi tiết/ })).toHaveAttribute("href", "/kudos");
  });

  it("honours an explicit href", () => {
    render(<KudosSection ctaLabel="Chi tiết" href="/kudos/2025" />);
    expect(screen.getByRole("link", { name: /Chi tiết/ })).toHaveAttribute("href", "/kudos/2025");
  });

  it.each(["vi", "en"] as const)("keeps the %s badge and body as two visible lines", (locale) => {
    const kudos = homeMessages[locale].kudos;
    const { container } = render(
      <KudosSection
        eyebrow={kudos.label}
        title={kudos.title}
        description={descriptionFor(locale)}
        ctaLabel={kudos.detail}
      />,
    );
    const body = [...container.querySelectorAll("p")].find((p) =>
      p.textContent?.includes(kudos.badge),
    );
    expect(body).toBeDefined();
    // Without whitespace-pre-line the newline collapses and the badge line runs
    // into the body copy, which is how this block reads in the design.
    expect(body!.className).toContain("whitespace-pre-line");
    expect(body!.textContent).toContain(kudos.description);
    expect(body!.textContent).toContain("\n");
  });

  it("renders the KUDOS wordmark with an accessible name and keeps the panel art decorative", () => {
    const { container } = render(<KudosSection />);
    expect(screen.getByAltText("Sun* Kudos")).toHaveAttribute(
      "src",
      expect.stringContaining("kudos-logo"),
    );
    const decorative = container.querySelectorAll('img[alt=""]');
    expect(decorative).toHaveLength(1);
    expect(decorative[0]).toHaveAttribute("src", expect.stringContaining("kudos-bg"));
  });

  it("renders a single level-2 heading so it nests under a page's h1", () => {
    const { container } = render(<KudosSection />);
    expect(container.querySelectorAll("h1")).toHaveLength(0);
    expect(container.querySelectorAll("h2")).toHaveLength(1);
  });
});
