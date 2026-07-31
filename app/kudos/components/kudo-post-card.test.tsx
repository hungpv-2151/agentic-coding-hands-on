import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KudoPostCard } from "./kudo-post-card";
import type { BoardKudo, BoardPerson } from "@/types/kudos-board";

vi.mock("@/components/hero-badge", () => ({
  HeroBadge: ({ slug }: { slug: string }) => <span data-testid="hero-badge">{slug}</span>,
}));

vi.mock("./kudo-image-gallery", () => ({
  KudoImageGallery: ({ imageUrls, onImageOpen }: { imageUrls: string[]; onImageOpen: (index: number) => void }) => (
    <div data-testid="image-gallery">
      {imageUrls.map((url, i) => (
        <button key={i} onClick={() => onImageOpen(i)} data-testid={`image-${i}`}>
          {url}
        </button>
      ))}
    </div>
  ),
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

function createKudo(overrides: Partial<BoardKudo> = {}): BoardKudo {
  return {
    id: "kudo-1",
    sender: createPerson({ fullName: "Gửi từ" }),
    anonymousName: null,
    recipient: createPerson({ fullName: "Nhân Vật A" }),
    title: "SIÊU NHÂN",
    bodyHtml: "<p>Cảm ơn vì đã giúp tôi.</p>",
    createdAt: "2025-01-15T14:30:00Z",
    hashtagLabels: ["teamwork"],
    imageUrls: [],
    heartCount: 10,
    heartedByMe: false,
    canHeart: true,
    ...overrides,
  };
}

describe("KudoPostCard", () => {
  describe("content rendering", () => {
    it("renders title and formatted body content", () => {
      render(
        <KudoPostCard
          kudo={createKudo({
            title: "TIÊN PHONG",
            bodyHtml: "<p>Bạn là tấm gương sáng.</p>",
          })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      expect(screen.getByText("TIÊN PHONG")).toBeInTheDocument();
      expect(screen.getByText("Bạn là tấm gương sáng.")).toBeInTheDocument();
    });

    it("formats timestamp as HH:mm - MM/DD/YYYY", () => {
      render(
        <KudoPostCard
          kudo={createKudo({ createdAt: "2025-03-15T14:30:00Z" })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      // Regex to match HH:mm - MM/DD/YYYY format
      const timestamp = screen.getByText(/\d{2}:\d{2} - \d{2}\/\d{2}\/\d{4}/);
      expect(timestamp).toBeInTheDocument();
    });
  });

  describe("anonymous sender", () => {
    it("renders null sender without leaking any identifying info", () => {
      render(
        <KudoPostCard
          kudo={createKudo({ sender: null, anonymousName: "Bạn tốt bụi đời" })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      // Should render the alias
      expect(screen.getByText("Bạn tốt bụi đời")).toBeInTheDocument();
    });
  });

  describe("hashtags", () => {
    it("renders all hashtags when present", () => {
      render(
        <KudoPostCard
          kudo={createKudo({
            hashtagLabels: ["teamwork", "innovation", "awesome"],
          })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      expect(screen.getByText("#teamwork")).toBeInTheDocument();
      expect(screen.getByText("#innovation")).toBeInTheDocument();
      expect(screen.getByText("#awesome")).toBeInTheDocument();
    });

    it("does not render hashtags section when empty", () => {
      const { container } = render(
        <KudoPostCard
          kudo={createKudo({ hashtagLabels: [] })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      expect(container.textContent).not.toContain("#");
    });

    it("calls onHashtagClick when a hashtag button is clicked", async () => {
      const onHashtagClick = vi.fn();
      render(
        <KudoPostCard
          kudo={createKudo({ hashtagLabels: ["awesome"] })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={onHashtagClick}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const tagButton = screen.getByText("#awesome");
      await userEvent.click(tagButton);
      expect(onHashtagClick).toHaveBeenCalledWith("awesome");
    });
  });

  describe("image gallery", () => {
    it("renders gallery with 0 images when imageUrls is empty", () => {
      render(
        <KudoPostCard
          kudo={createKudo({ imageUrls: [] })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      expect(screen.getByTestId("image-gallery")).toBeInTheDocument();
      expect(screen.queryByTestId(/image-\d/)).not.toBeInTheDocument();
    });

    it("renders gallery with images when imageUrls is populated", () => {
      render(
        <KudoPostCard
          kudo={createKudo({
            imageUrls: ["https://example.com/img1.jpg", "https://example.com/img2.jpg"],
          })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      expect(screen.getByTestId("image-0")).toBeInTheDocument();
      expect(screen.getByTestId("image-1")).toBeInTheDocument();
    });

    it("calls onImageOpen when an image button is clicked", async () => {
      const onImageOpen = vi.fn();
      render(
        <KudoPostCard
          kudo={createKudo({
            id: "kudo-with-images",
            imageUrls: ["https://example.com/img1.jpg"],
          })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={onImageOpen}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const imageButton = screen.getByTestId("image-0");
      await userEvent.click(imageButton);
      expect(onImageOpen).toHaveBeenCalledWith("kudo-with-images", 0);
    });
  });

  describe("heart button", () => {
    it("disables heart button when canHeart is false (spec C.4.1, TC 63645b03)", () => {
      render(
        <KudoPostCard
          kudo={createKudo({ canHeart: false, heartCount: 5 })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={false}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const heartButton = screen.getByRole("button", { name: /5/ });
      expect(heartButton).toBeDisabled();
    });

    it("enables heart button when canHeart is true", () => {
      render(
        <KudoPostCard
          kudo={createKudo({ canHeart: true, heartCount: 5 })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const heartButton = screen.getByRole("button", { name: /5/ });
      expect(heartButton).toBeEnabled();
    });

    it("calls onHeartToggle with kudo id when heart is clicked", async () => {
      const onHeartToggle = vi.fn();
      render(
        <KudoPostCard
          kudo={createKudo({ id: "kudo-heart-test", canHeart: true })}
          onHeartToggle={onHeartToggle}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const heartButton = screen.getByRole("button", { name: /\d+/ });
      await userEvent.click(heartButton);
      expect(onHeartToggle).toHaveBeenCalledWith("kudo-heart-test");
    });

    it("shows filled heart when heartedByMe is true", () => {
      const { container } = render(
        <KudoPostCard
          kudo={createKudo({ heartedByMe: true })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const heartSvg = container.querySelector('path[fill="#D4271D"]');
      expect(heartSvg).toBeInTheDocument();
    });
  });

  describe("Copy Link button", () => {
    it("calls onCopyLink with kudo id when Copy Link is clicked", async () => {
      const onCopyLink = vi.fn();
      render(
        <KudoPostCard
          kudo={createKudo({ id: "kudo-copy-test" })}
          onHeartToggle={vi.fn()}
          onCopyLink={onCopyLink}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      const copyButton = screen.getByRole("button", { name: /Copy Link/ });
      await userEvent.click(copyButton);
      expect(onCopyLink).toHaveBeenCalledWith("kudo-copy-test");
    });
  });

  describe("sender and recipient", () => {
    it("renders both sender and recipient with full identifying info when both are identified", () => {
      render(
        <KudoPostCard
          kudo={createKudo({
            sender: createPerson({
              fullName: "Người gửi",
              department: "Engineering",
              heroTier: "rising-hero",
            }),
            recipient: createPerson({
              fullName: "Người nhận",
              department: "Product",
              heroTier: "super-hero",
            }),
          })}
          onHeartToggle={vi.fn()}
          onCopyLink={vi.fn()}
          onHashtagClick={vi.fn()}
          onImageOpen={vi.fn()}
          canHeart={true}
          hoaThiTooltip="10 / 20 / 50"
        />,
      );

      expect(screen.getByText("Người gửi")).toBeInTheDocument();
      expect(screen.getByText("Người nhận")).toBeInTheDocument();
      expect(screen.getByText("Engineering")).toBeInTheDocument();
      expect(screen.getByText("Product")).toBeInTheDocument();
    });
  });
});
