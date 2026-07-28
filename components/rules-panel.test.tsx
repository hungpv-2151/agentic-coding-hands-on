import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RulesPanel } from "./rules-panel";
import type { RulesPanelContent } from "@/types/rules";

const mockContent: RulesPanelContent = {
  title: "Thể lệ",
  receiver: {
    heading: "NGƯỜI NHẬN KUDOS: HUY HIỆU HERO CHO NHỮNG ẢNH HƯỞNG TÍCH CỰC",
    description:
      "Dựa trên số lượng đồng đội gửi trao Kudos, bạn sẽ sở hữu Huy hiệu Hero tương ứng, được hiển thị trực tiếp cạnh tên profile",
    tiers: [
      {
        slug: "new-hero",
        name: "New Hero",
        condition: "Có 1-4 người gửi Kudos cho bạn",
        description: "Hành trình lan tỏa điều tốt đẹp bắt đầu",
      },
      {
        slug: "rising-hero",
        name: "Rising Hero",
        condition: "Có 5-9 người gửi Kudos cho bạn",
        description: "Hình ảnh bạn đang lớn dần",
      },
      {
        slug: "super-hero",
        name: "Super Hero",
        condition: "Có 10–20 người gửi Kudos cho bạn",
        description: "Bạn đã trở thành biểu tượng",
      },
      {
        slug: "legend-hero",
        name: "Legend Hero",
        condition: "Có hơn 20 người gửi Kudos cho bạn",
        description: "Bạn đã trở thành huyền thoại",
      },
    ],
  },
  sender: {
    heading: "NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON",
    description: "Mỗi lời Kudos bạn gửi sẽ được đăng tải trên hệ thống",
    badges: [
      { slug: "revival", name: "REVIVAL" },
      { slug: "touch-of-light", name: "TOUCH OF LIGHT" },
      { slug: "stay-gold", name: "STAY GOLD" },
      { slug: "flow-to-horizon", name: "FLOW TO HORIZON" },
      { slug: "beyond-the-boundary", name: "BEYOND THE BOUNDARY" },
      { slug: "root-further", name: "ROOT FURTHER" },
    ],
    note: "Những Sunner thu thập trọn bộ 6 icon sẽ nhận về một phần quà",
  },
  national: {
    heading: "KUDOS QUỐC DÂN",
    description: "5 Kudos nhận về nhiều ❤️ nhất toàn Sun*",
  },
  close: "Đóng",
  writeKudos: "Viết KUDOS",
};

describe("RulesPanel", () => {
  // TC_THELE_GUI_001: Panel renders all elements
  it("TC_THELE_GUI_001: Should render panel with all elements (title, description, tiers, 6 badges, footer)", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    // Check title
    expect(screen.getByText("Thể lệ")).toBeInTheDocument();

    // Check hero heading and description
    expect(
      screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO CHO NHỮNG ẢNH HƯỞNG TÍCH CỰC")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Dựa trên số lượng đồng đội gửi trao Kudos, bạn sẽ sở hữu Huy hiệu Hero tương ứng, được hiển thị trực tiếp cạnh tên profile"
      )
    ).toBeInTheDocument();

    // Check all 4 hero tiers (by their conditions)
    expect(screen.getByText("Có 1-4 người gửi Kudos cho bạn")).toBeInTheDocument();
    expect(screen.getByText("Có 5-9 người gửi Kudos cho bạn")).toBeInTheDocument();
    expect(screen.getByText("Có 10–20 người gửi Kudos cho bạn")).toBeInTheDocument();
    expect(screen.getByText("Có hơn 20 người gửi Kudos cho bạn")).toBeInTheDocument();

    // Check badges heading
    expect(
      screen.getByText("NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON")
    ).toBeInTheDocument();

    // Check all 6 badge names
    expect(screen.getByText("REVIVAL")).toBeInTheDocument();
    expect(screen.getByText("TOUCH OF LIGHT")).toBeInTheDocument();
    expect(screen.getByText("STAY GOLD")).toBeInTheDocument();
    expect(screen.getByText("FLOW TO HORIZON")).toBeInTheDocument();
    expect(screen.getByText("BEYOND THE BOUNDARY")).toBeInTheDocument();
    expect(screen.getByText("ROOT FURTHER")).toBeInTheDocument();

    // Check national section
    expect(screen.getByText("KUDOS QUỐC DÂN")).toBeInTheDocument();

    // Check footer buttons
    expect(screen.getByText("Đóng")).toBeInTheDocument();
    expect(screen.getByText("Viết KUDOS")).toBeInTheDocument();
  });

  // TC_THELE_FUN_003: "Đóng" closes the panel
  it("TC_THELE_FUN_003: Should close panel when Đóng button is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const closeButton = screen.getByText("Đóng");
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // TC_THELE_FUN_004: "Viết KUDOS" fires its callback
  it("TC_THELE_FUN_004: Should call onWriteKudos when Viết KUDOS button is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS");
    await user.click(writeKudosButton);

    expect(onWriteKudos).toHaveBeenCalledTimes(1);
  });

  // TC_THELE_GUI_003: Disabled footer button is rendered dimmed
  it("TC_THELE_GUI_003: Should render Viết KUDOS button as disabled when writeKudosDisabled is true", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
        writeKudosDisabled={true}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS") as HTMLButtonElement;
    expect(writeKudosButton).toBeDisabled();
    expect(writeKudosButton).toHaveClass("disabled:opacity-40");
  });

  // TC_THELE_FUN_005: Disabled button rejects clicks
  it("TC_THELE_FUN_005: Should not call onWriteKudos when disabled button is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
        writeKudosDisabled={true}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS");
    await user.click(writeKudosButton);

    expect(onWriteKudos).not.toHaveBeenCalled();
  });

  // TC_THELE_FUN_001: Content scrolls when it overflows
  it("TC_THELE_FUN_001: Should have scrollable container for content", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    const { container } = render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    // The content wrapper should have overflow-y-auto class
    const scrollableDiv = container.querySelector(".overflow-y-auto");
    expect(scrollableDiv).toBeInTheDocument();
  });

  // TC_THELE_GUI_002: Button styling - secondary vs primary
  it("TC_THELE_GUI_002: Should render Đóng as secondary/outlined and Viết KUDOS as primary gold", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const closeButton = screen.getByText("Đóng") as HTMLButtonElement;
    const writeKudosButton = screen.getByText("Viết KUDOS") as HTMLButtonElement;

    // Đóng should be secondary/outlined with border
    expect(closeButton).toHaveClass("border");
    expect(closeButton).toHaveClass("bg-gold/10");

    // Viết KUDOS should be primary gold
    expect(writeKudosButton).toHaveClass("bg-gold");
  });

  // TC_THELE_FUN_002: No scroll when content fits
  it("TC_THELE_FUN_002: Should have overflow-y-auto available even when content fits", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    const { container } = render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    // The scrollable container should still exist and be set up for overflow
    const scrollableDiv = container.querySelector(".overflow-y-auto");
    expect(scrollableDiv).toBeInTheDocument();
  });

  // Clicking backdrop should close panel
  it("Should close panel when backdrop is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    const { container } = render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const backdrop = container.querySelector(".fixed.inset-0") as HTMLElement;
    fireEvent.click(backdrop);

    expect(onClose).toHaveBeenCalled();
  });

  // Clicking inside the panel should not close it
  it("Should not close panel when clicking inside the panel content", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanel
        content={mockContent}
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const title = screen.getByRole("heading", { level: 2 });
    await user.click(title);

    expect(onClose).not.toHaveBeenCalled();
  });
});
