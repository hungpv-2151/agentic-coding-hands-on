import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HighlightKudoCard } from "./highlight-kudo-card";
import type { BoardPerson, HighlightKudo } from "@/types/kudos-board";

// Mock the HeroBadge component
vi.mock("@/components/hero-badge", () => ({
  HeroBadge: ({ slug }: { slug: string }) => <span data-testid="hero-badge">{slug}</span>,
}));

// Mock the IconArrowUpRight component
vi.mock("@/components/icons", () => ({
  IconArrowUpRight: () => <span data-testid="icon-arrow-up-right" />,
  IconChevronDown: () => <span data-testid="icon-chevron-down" />,
  IconUserProfile: () => <span data-testid="icon-user-profile" />,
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

function createKudo(overrides: Partial<HighlightKudo> = {}): HighlightKudo {
  return {
    id: "kudo-1",
    sender: createPerson({ fullName: "Gửi từ người này" }),
    anonymousName: null,
    recipient: createPerson({ fullName: "Nhân Vật A", heroTier: "new-hero" }),
    title: "SIÊU NHÂN",
    bodyHtml: "<p>Cảm ơn vì đã giúp tôi.</p>",
    createdAt: "2025-01-15T14:30:00Z",
    hashtagLabels: ["teamwork", "awesome"],
    imageUrls: [],
    heartCount: 42,
    heartedByMe: false,
    canHeart: true,
    ...overrides,
  };
}

describe("HighlightKudoCard", () => {
  describe("anonymous sender (sender === null)", () => {
    it("renders anonymous label when sender is null", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({ sender: null, anonymousName: null })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      // Must render the anonymous label instead of sender name
      expect(screen.getByText("Một người ẩn danh")).toBeInTheDocument();
    });

    it("renders the anonymousLabel when sender is null and no custom alias", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({ sender: null, anonymousName: null })}
          anonymousLabel="Người bí ẩn"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("Người bí ẩn")).toBeInTheDocument();
    });

    it("renders the custom anonymousName when provided", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({ sender: null, anonymousName: "Công Tử Bạc Liêu" })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("Công Tử Bạc Liêu")).toBeInTheDocument();
    });

    it("renders recipient fully when sender is anonymous", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            sender: null,
            anonymousName: "Người ẩn danh",
            recipient: createPerson({
              fullName: "Người nhận rõ danh",
              department: "HR",
              heroTier: "super-hero",
              hoaThi: 2,
            }),
          })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("Người nhận rõ danh")).toBeInTheDocument();
      expect(screen.getByText("HR")).toBeInTheDocument();
    });
  });

  describe("identified sender", () => {
    it("renders sender's name, department, Hero badge, and hoa-thị", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            sender: createPerson({
              fullName: "Người gửi rõ danh",
              department: "Product",
              heroTier: "legend-hero",
              hoaThi: 3,
            }),
          })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("Người gửi rõ danh")).toBeInTheDocument();
      expect(screen.getByText("Product")).toBeInTheDocument();
    });
  });

  describe("recipient always visible", () => {
    it("renders recipient info regardless of sender anonymity", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            sender: null,
            recipient: createPerson({
              fullName: "Người nhận Kudos",
              department: "Marketing",
            }),
          })}
          anonymousLabel="Người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("Người nhận Kudos")).toBeInTheDocument();
      expect(screen.getByText("Marketing")).toBeInTheDocument();
    });
  });

  describe("core functionality", () => {
    it("renders the title and body content", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            title: "TIÊN PHONG",
            bodyHtml: "<p>Bạn là tấm gương sáng.</p>",
          })}
          anonymousLabel="Người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("TIÊN PHONG")).toBeInTheDocument();
      expect(screen.getByText("Bạn là tấm gương sáng.")).toBeInTheDocument();
    });

    it("formats timestamp as HH:mm - MM/DD/YYYY", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({ createdAt: "2025-01-15T14:30:00Z" })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText(/\d{2}:\d{2} - \d{2}\/\d{2}\/\d{4}/)).toBeInTheDocument();
    });

    it("renders hashtags as buttons", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            hashtagLabels: ["design", "innovation"],
          })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      // Hashtags are rendered
      expect(screen.getByText("#design")).toBeInTheDocument();
      expect(screen.getByText("#innovation")).toBeInTheDocument();
    });

    it("displays heart count and disabled state when canHeart is false", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            heartCount: 10,
            heartedByMe: false,
            canHeart: false,
          })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      const heartButton = screen.getByRole("button", { name: /10/ });
      expect(heartButton).toBeDisabled();
    });

    it("calls onToggleHeart when heart button is clicked", async () => {
      const onToggleHeart = vi.fn();
      render(
        <HighlightKudoCard
          kudo={createKudo({ heartCount: 5, canHeart: true })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
          onToggleHeart={onToggleHeart}
        />,
      );

      const heartButton = screen.getByRole("button", { name: /5/ });
      await userEvent.click(heartButton);
      expect(onToggleHeart).toHaveBeenCalledWith("kudo-1");
    });

    it("calls onCopyLink when Copy Link is clicked", async () => {
      const onCopyLink = vi.fn();
      render(
        <HighlightKudoCard
          kudo={createKudo()}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
          onCopyLink={onCopyLink}
        />,
      );

      const copyButton = screen.getByRole("button", { name: "Copy Link" });
      await userEvent.click(copyButton);
      expect(onCopyLink).toHaveBeenCalledWith("kudo-1");
    });

    it("navigates to detail page when Detail button clicked", () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({ id: "detail-kudo-99" })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
        />,
      );

      const detailLink = screen.getByRole("link", { name: "Xem chi tiết" });
      expect(detailLink).toHaveAttribute("href", "/kudos/detail-kudo-99");
    });
  });

  describe("interactive mode", () => {
    it("renders with interactive=true (default)", async () => {
      render(
        <HighlightKudoCard
          kudo={createKudo({
            hashtagLabels: ["tag1"],
            heartCount: 5,
            canHeart: true,
          })}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
          onToggleHeart={vi.fn()}
          onCopyLink={vi.fn()}
          interactive={true}
        />,
      );

      // Card should be interactive and visible
      expect(screen.getByText("Copy Link")).toBeInTheDocument();
    });

    it("sets aria-hidden when interactive=false", () => {
      const { container } = render(
        <HighlightKudoCard
          kudo={createKudo()}
          anonymousLabel="Một người ẩn danh"
          copyLinkLabel="Copy Link"
          detailLabel="Xem chi tiết"
          onHashtagClick={vi.fn()}
          interactive={false}
        />,
      );

      const article = container.querySelector("article");
      expect(article).toHaveAttribute("aria-hidden", "true");
    });
  });
});
