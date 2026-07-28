import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RulesBadgeGrid } from "./rules-badge-grid";
import type { RulesBadge } from "@/types/rules";

const mockBadges: RulesBadge[] = [
  { slug: "revival", name: "REVIVAL" },
  { slug: "touch-of-light", name: "TOUCH OF LIGHT" },
  { slug: "stay-gold", name: "STAY GOLD" },
  { slug: "flow-to-horizon", name: "FLOW TO HORIZON" },
  { slug: "beyond-the-boundary", name: "BEYOND THE BOUNDARY" },
  { slug: "root-further", name: "ROOT FURTHER" },
];

describe("RulesBadgeGrid", () => {
  // TC_THELE_GUI_001: Badge grid renders all 6 badges
  it("TC_THELE_GUI_001: Should render all 6 collectible badges with names", () => {
    render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON"
        description="Mỗi lời Kudos bạn gửi sẽ được đăng tải"
        badges={mockBadges}
        note="Những Sunner thu thập trọn bộ 6 icon"
      />
    );

    // Check all badge names are rendered
    expect(screen.getByText("REVIVAL")).toBeInTheDocument();
    expect(screen.getByText("TOUCH OF LIGHT")).toBeInTheDocument();
    expect(screen.getByText("STAY GOLD")).toBeInTheDocument();
    expect(screen.getByText("FLOW TO HORIZON")).toBeInTheDocument();
    expect(screen.getByText("BEYOND THE BOUNDARY")).toBeInTheDocument();
    expect(screen.getByText("ROOT FURTHER")).toBeInTheDocument();
  });

  // Badges should be in a 2x3 grid layout
  it("Should render badges in 2 rows of 3", () => {
    const { container } = render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON"
        description="Mỗi lời Kudos bạn gửi sẽ được đăng tải"
        badges={mockBadges}
        note="Những Sunner thu thập trọn bộ 6 icon"
      />
    );

    // Count rows with flex layout
    const rows = container.querySelectorAll(".flex.items-start.justify-between");
    expect(rows.length).toBe(2);

    // Each row should have 3 badges
    rows.forEach((row) => {
      const badgeContainers = row.querySelectorAll(".flex.w-20.flex-col");
      expect(badgeContainers.length).toBe(3);
    });
  });

  // Should render heading and description
  it("Should render heading and description", () => {
    render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON"
        description="Mỗi lời Kudos bạn gửi sẽ được đăng tải"
        badges={mockBadges}
        note="Những Sunner thu thập trọn bộ 6 icon"
      />
    );

    expect(
      screen.getByText("NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mỗi lời Kudos bạn gửi sẽ được đăng tải")
    ).toBeInTheDocument();
  });

  // Should render trailing note
  it("Should render the trailing note", () => {
    render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON"
        description="Mỗi lời Kudos bạn gửi sẽ được đăng tải"
        badges={mockBadges}
        note="Những Sunner thu thập trọn bộ 6 icon sẽ nhận về một phần quà"
      />
    );

    expect(
      screen.getByText("Những Sunner thu thập trọn bộ 6 icon sẽ nhận về một phần quà")
    ).toBeInTheDocument();
  });

  // Should render badge images
  it("Should render badge images", () => {
    const { container } = render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON"
        description="Mỗi lời Kudos bạn gửi sẽ được đăng tải"
        badges={mockBadges}
        note="Những Sunner thu thập trọn bộ 6 icon"
      />
    );

    // Check for img elements
    const images = container.querySelectorAll("img");
    expect(images.length).toBe(6);

    // Verify all images have src attributes pointing to badge assets
    const srcs = Array.from(images)
      .map((img) => (img as HTMLImageElement).src)
      .filter((src) => src);
    expect(srcs.length).toBe(6);
  });

  // Images should have correct dimensions
  it("Badge images should have correct src paths", () => {
    const { container } = render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON"
        description="Mỗi lời Kudos bạn gửi sẽ được đăng tải"
        badges={mockBadges}
        note="Những Sunner thu thập trọn bộ 6 icon"
      />
    );

    const images = container.querySelectorAll("img") as NodeListOf<HTMLImageElement>;

    // Check that image sources contain expected paths
    const srcs = Array.from(images).map((img) => img.src);
    expect(srcs.some((src) => src.includes("badge-revival"))).toBe(true);
    expect(srcs.some((src) => src.includes("badge-touch-of-light"))).toBe(true);
    expect(srcs.some((src) => src.includes("badge-stay-gold"))).toBe(true);
  });

  // Handle missing badges gracefully
  it("Should not render badge if artwork is not found", () => {
    const incompleteBadges: RulesBadge[] = [
      { slug: "revival", name: "REVIVAL" },
      { slug: "nonexistent", name: "NONEXISTENT" }, // No artwork defined
    ];

    const { container } = render(
      <RulesBadgeGrid
        heading="Test"
        description="Test"
        badges={incompleteBadges}
        note="Test"
      />
    );

    // Should only render 1 image (revival)
    const images = container.querySelectorAll("img");
    expect(images.length).toBe(1);
  });

  // Empty badges array
  it("Should render heading and note even with empty badges array", () => {
    render(
      <RulesBadgeGrid
        heading="NGƯỜI GỬI KUDOS"
        description="Description"
        badges={[]}
        note="Note text"
      />
    );

    expect(screen.getByText("NGƯỜI GỬI KUDOS")).toBeInTheDocument();
    expect(screen.getByText("Note text")).toBeInTheDocument();
  });
});
