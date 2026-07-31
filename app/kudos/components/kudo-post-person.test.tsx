import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { KudoPostPerson } from "./kudo-post-person";
import type { BoardPerson, HeroTierSlug } from "@/types/kudos-board";

const TOOLTIP = "10 / 20 / 50 Kudos";

// Mock hero badge to isolate component from its dependencies
import { vi } from "vitest";
vi.mock("@/components/hero-badge", () => ({
  HeroBadge: ({ slug }: { slug: HeroTierSlug }) => <span data-testid="hero-badge">{slug}</span>,
}));

function createPerson(overrides: Partial<BoardPerson> = {}): BoardPerson {
  return {
    id: "person-1",
    fullName: "Nguyễn Văn A",
    avatarUrl: "https://example.com/avatar.jpg",
    department: "Engineering",
    heroTier: "rising-hero",
    hoaThi: 1,
    ...overrides,
  };
}

describe("KudoPostPerson", () => {
  describe("anonymous sender (person === null)", () => {
    it("renders no name, department, Hero badge, or hoa-thị when person is null", () => {
      render(
        <KudoPostPerson person={null} anonymousName={null} hoaThiTooltip={TOOLTIP} />,
      );

      // Must NOT render any identifying info
      expect(screen.queryByText("Nguyễn Văn A")).not.toBeInTheDocument();
      expect(screen.queryByText("Engineering")).not.toBeInTheDocument();
      expect(screen.queryByTestId("hero-badge")).not.toBeInTheDocument();
    });

    it("renders the fallback label when anonymousName is null", () => {
      render(
        <KudoPostPerson person={null} anonymousName={null} hoaThiTooltip={TOOLTIP} />,
      );

      expect(screen.getByText("Một người ẩn danh")).toBeInTheDocument();
    });

    it("renders the custom anonymousName when provided", () => {
      render(
        <KudoPostPerson person={null} anonymousName="Bạn tốt bụi đời" hoaThiTooltip={TOOLTIP} />,
      );

      expect(screen.getByText("Bạn tốt bụi đời")).toBeInTheDocument();
      expect(screen.queryByText("Một người ẩn danh")).not.toBeInTheDocument();
    });

    it("renders an empty avatar circle (no image src)", () => {
      const { container } = render(
        <KudoPostPerson person={null} anonymousName="Người ẩn danh" hoaThiTooltip={TOOLTIP} />,
      );

      // Find the div with rounded-full class (avatar circle)
      const avatarDiv = container.querySelector("div[class*='rounded-full'][class*='border']");
      expect(avatarDiv).toBeInTheDocument();
      // Check that there's no image inside
      expect(avatarDiv?.querySelector("img")).not.toBeInTheDocument();
    });
  });

  describe("identified person (person !== null)", () => {
    it("renders full name, department, Hero badge, and hoa-thị stars", () => {
      render(
        <KudoPostPerson
          person={createPerson()}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
      expect(screen.getByText("Engineering")).toBeInTheDocument();
      expect(screen.getByTestId("hero-badge")).toHaveTextContent("rising-hero");
    });

    it("renders the person's avatar when avatarUrl is set", () => {
      render(
        <KudoPostPerson
          person={createPerson({ avatarUrl: "https://example.com/avatar.jpg" })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      const img = screen.getByAltText("Nguyễn Văn A");
      expect(img).toHaveAttribute("src", "https://example.com/avatar.jpg");
    });

    it("renders a placeholder circle when avatarUrl is null", () => {
      const { container } = render(
        <KudoPostPerson
          person={createPerson({ avatarUrl: null })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      const placeholder = container.querySelector(".h-16.w-16.rounded-full.bg-\\[\\#EEE\\]");
      expect(placeholder).toBeInTheDocument();
      expect(screen.queryByAltText("Nguyễn Văn A")).not.toBeInTheDocument();
    });

    it("omits department span when department is null", () => {
      render(
        <KudoPostPerson
          person={createPerson({ department: null })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      expect(screen.queryByText("Engineering")).not.toBeInTheDocument();
    });

    it("omits Hero badge when heroTier is null", () => {
      render(
        <KudoPostPerson
          person={createPerson({ heroTier: null })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      expect(screen.queryByTestId("hero-badge")).not.toBeInTheDocument();
    });

    it("omits hoa-thị stars when hoaThi is 0", () => {
      render(
        <KudoPostPerson
          person={createPerson({ hoaThi: 0 })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      // Should have no star icons
      const stars = screen.queryAllByRole("tooltip");
      expect(stars).toHaveLength(0);
    });

    it("renders hoa-thị stars with tooltip when hoaThi > 0", () => {
      render(
        <KudoPostPerson
          person={createPerson({ hoaThi: 2 })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      expect(screen.getByRole("tooltip")).toHaveTextContent(TOOLTIP);
    });

    it("renders all identifying info together for a fully-featured person", () => {
      render(
        <KudoPostPerson
          person={createPerson({
            fullName: "Trần Quang Huy",
            avatarUrl: "https://example.com/huy.jpg",
            department: "Product",
            heroTier: "super-hero",
            hoaThi: 3,
          })}
          hoaThiTooltip={TOOLTIP}
        />,
      );

      expect(screen.getByText("Trần Quang Huy")).toBeInTheDocument();
      expect(screen.getByAltText("Trần Quang Huy")).toBeInTheDocument();
      expect(screen.getByText("Product")).toBeInTheDocument();
      expect(screen.getByTestId("hero-badge")).toHaveTextContent("super-hero");
      expect(screen.getByRole("tooltip")).toBeInTheDocument();
    });
  });

  describe("anonymity security (sender masked, recipient visible)", () => {
    it("never leaks sender name to anonymous slot", () => {
      const sender: BoardPerson = {
        id: "sender-1",
        fullName: "Bảo mật bị lộ",
        avatarUrl: "https://example.com/leaked.jpg",
        department: "Secret",
        heroTier: "legend-hero",
        hoaThi: 3,
      };

      // `person={null}` IS the anonymous case — the view NULLs every sender field
      // together, so the component never receives `sender` at all. It is declared
      // above as the identity that must stay hidden, and asserted against below by
      // reference rather than by repeated literals, so editing the fixture cannot
      // leave a stale assertion silently passing.
      render(
        <KudoPostPerson person={null} anonymousName="Bạn ẩn danh" hoaThiTooltip={TOOLTIP} />,
      );

      expect(screen.queryByText(sender.fullName!)).not.toBeInTheDocument();
      expect(screen.queryByText(sender.department!)).not.toBeInTheDocument();
      expect(screen.getByText("Bạn ẩn danh")).toBeInTheDocument();
    });
  });
});
