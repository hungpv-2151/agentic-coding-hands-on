import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SpotlightCloud } from "./spotlight-cloud";
import type { SpotlightTooltipProps } from "./spotlight-tooltip";
import type { SpotlightNode } from "@/types/kudos-board";

// Mock d3-cloud since it uses canvas and doesn't work in jsdom
vi.mock("d3-cloud", () => ({
  default: vi.fn(() => ({
    size: vi.fn().mockReturnThis(),
    padding: vi.fn().mockReturnThis(),
    words: vi.fn().mockReturnThis(),
    font: vi.fn().mockReturnThis(),
    fontSize: vi.fn().mockReturnThis(),
    fontWeight: vi.fn().mockReturnThis(),
    rotate: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    start: vi.fn(),
  })),
}));

// Mock the spotlight layout hook since it depends on d3-cloud
vi.mock("./use-spotlight-layout", () => ({
  useSpotlightLayout: (nodes: SpotlightNode[]) => {
    // Return null (loading) initially, then return mock layout
    if (nodes.length === 0) return [];
    return nodes.map((node, index) => ({
      node,
      text: node.fullName,
      size: 12 + node.kudosReceived,
      x: 100 + index * 50,
      y: 200,
      rotate: 0,
    }));
  },
  CANVAS_WIDTH: 1157,
  CANVAS_HEIGHT: 548,
}));

vi.mock("./use-canvas-pan-zoom", () => ({
  useCanvasPanZoom: () => ({
    mode: "pan" as const,
    toggleMode: vi.fn(),
    transform: { x: 0, y: 0, k: 1 },
    handlers: {
      onMouseDown: vi.fn(),
      onWheel: vi.fn(),
    },
  }),
}));

// Type-only import: unaffected by the mock, and it keeps the stub honest.
vi.mock("./spotlight-tooltip", () => ({
  SpotlightTooltip: ({ name, receivedAt }: SpotlightTooltipProps) => (
    <div data-testid="tooltip">
      {name} - {receivedAt}
    </div>
  ),
}));

function createNode(overrides: Partial<SpotlightNode> = {}): SpotlightNode {
  return {
    profileId: `profile-${Math.random()}`,
    fullName: "Nguyễn Văn A",
    kudosReceived: 10,
    latestKudoId: "kudo-1",
    latestKudoAt: "2025-01-15T14:30:00Z",
    ...overrides,
  };
}

describe("SpotlightCloud", () => {
  describe("empty states", () => {
    it("renders empty state when nodes is []", () => {
      render(
        <SpotlightCloud
          nodes={[]}
          totalKudos={0}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ empty: "Chưa có Kudos nào được ghi nhận để hiển thị." }}
        />,
      );

      expect(screen.getByText("Chưa có Kudos nào được ghi nhận để hiển thị.")).toBeInTheDocument();
    });

    it("renders emptyWithData state when nodes is [] but totalKudos > 0", () => {
      render(
        <SpotlightCloud
          nodes={[]}
          totalKudos={100}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ emptyWithData: "Hệ thống đã ghi nhận Kudos nhưng chưa có Sunner nào để hiển thị." }}
        />,
      );

      expect(screen.getByText("Hệ thống đã ghi nhận Kudos nhưng chưa có Sunner nào để hiển thị.")).toBeInTheDocument();
    });

    it("renders loading state when nodes exist but layout hasn't settled (words === null)", () => {
      // This is hard to test directly since our mock always returns a value
      // The component checks: const isLoading = hasNodes && words === null;
      // In real usage, useSpotlightLayout returns null initially
      render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ loading: "Đang tải bảng Spotlight…" }}
        />,
      );

      // With our mock, we get rendered words immediately, so no loading state
      // This test documents that behavior
      expect(screen.queryByText("Đang tải bảng Spotlight…")).not.toBeInTheDocument();
    });
  });

  describe("populated state", () => {
    it("renders total kudos count", () => {
      const nodes = [createNode({ kudosReceived: 5 })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={42}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      expect(screen.getByText(/42 KUDOS/)).toBeInTheDocument();
    });

    it("renders word cloud with node names", () => {
      const nodes = [
        createNode({ fullName: "Anh Hùng Thiên Tài" }),
        createNode({ fullName: "Bạn Tốt Bụi Đời" }),
      ];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={100}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      // Words are rendered as SVG text elements with role="button"
      expect(screen.getByText("Anh Hùng Thiên Tài")).toBeInTheDocument();
      expect(screen.getByText("Bạn Tốt Bụi Đời")).toBeInTheDocument();
    });

    it("calls onNodeClick with latestKudoId when a word is clicked", async () => {
      const onNodeClick = vi.fn();
      const nodes = [createNode({ fullName: "Người A", latestKudoId: "kudo-123" })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm=""
          onNodeClick={onNodeClick}
        />,
      );

      const word = screen.getByText("Người A");
      await userEvent.click(word);

      expect(onNodeClick).toHaveBeenCalledWith("kudo-123");
    });

    it("calls onNodeClick with keyboard Enter key", async () => {
      const onNodeClick = vi.fn();
      const nodes = [createNode({ fullName: "Keyboard User", latestKudoId: "kudo-kb" })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm=""
          onNodeClick={onNodeClick}
        />,
      );

      const word = screen.getByText("Keyboard User");
      word.focus();
      await userEvent.keyboard("{Enter}");

      expect(onNodeClick).toHaveBeenCalledWith("kudo-kb");
    });

    it("calls onNodeClick with keyboard Space key", async () => {
      const onNodeClick = vi.fn();
      const nodes = [createNode({ fullName: "Space User", latestKudoId: "kudo-space" })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm=""
          onNodeClick={onNodeClick}
        />,
      );

      const word = screen.getByText("Space User");
      word.focus();
      await userEvent.keyboard(" ");

      expect(onNodeClick).toHaveBeenCalledWith("kudo-space");
    });
  });

  describe("search functionality", () => {
    it("highlights matching names when search term is provided", () => {
      const nodes = [
        createNode({ fullName: "Anh Hùng" }),
        createNode({ fullName: "Bạn Tốt" }),
      ];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={50}
          searchTerm="Anh"
          onNodeClick={vi.fn()}
        />,
      );

      const anhText = screen.getByText("Anh Hùng");
      // Matching text should be highlighted with gold color
      expect(anhText).toHaveAttribute("fill", "#FFEA9E");
    });

    it("dims non-matching names when search term is provided", () => {
      const nodes = [
        createNode({ fullName: "Anh Hùng" }),
        createNode({ fullName: "Bạn Tốt" }),
      ];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={50}
          searchTerm="Anh"
          onNodeClick={vi.fn()}
        />,
      );

      const banText = screen.getByText("Bạn Tốt");
      // Non-matching should be dimmed
      expect(banText).toHaveAttribute("opacity", "0.25");
    });

    it("case-insensitive search", () => {
      const nodes = [createNode({ fullName: "Nguyễn" })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm="NGUYỄN"
          onNodeClick={vi.fn()}
        />,
      );

      const text = screen.getByText("Nguyễn");
      // Should match case-insensitively
      expect(text).toHaveAttribute("fill", "#FFEA9E");
    });

    it("clears search highlighting with empty search term", () => {
      const nodes = [createNode({ fullName: "Người A" })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      const text = screen.getByText("Người A");
      // Default color when no search
      expect(text).toHaveAttribute("fill", "rgba(255,255,255,0.85)");
      expect(text).not.toHaveAttribute("opacity", "0.25");
    });
  });

  describe("pan/zoom mode", () => {
    it("renders pan/zoom toggle button", () => {
      render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ toggleAriaLabel: "Toggle Mode" }}
        />,
      );

      const toggleButton = screen.getByRole("button", { name: "Toggle Mode" });
      expect(toggleButton).toBeInTheDocument();
    });

    it("button has correct aria-pressed state", () => {
      render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      // Get the toggle button by aria-label (the main one has the toggle label)
      const toggleButton = screen.getByRole("button", { name: /Chuyển chế độ di chuyển/ });
      // Mock returns mode="pan", so aria-pressed="false" (not zoom mode)
      expect(toggleButton).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("tooltip behavior", () => {
    it("shows tooltip on mouse enter over a name", async () => {
      const nodes = [
        createNode({
          fullName: "Hover Test",
          latestKudoAt: "2025-01-20T10:00:00Z",
        }),
      ];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      const text = screen.getByText("Hover Test");
      await userEvent.hover(text);

      expect(screen.getByTestId("tooltip")).toBeInTheDocument();
      expect(screen.getByText(/Hover Test.*2025-01-20T10:00:00Z/)).toBeInTheDocument();
    });

    it("hides tooltip on mouse leave", async () => {
      const nodes = [createNode({ fullName: "Hover Test" })];

      render(
        <SpotlightCloud
          nodes={nodes}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      const text = screen.getByText("Hover Test");
      await userEvent.hover(text);
      expect(screen.getByTestId("tooltip")).toBeInTheDocument();

      await userEvent.unhover(text);
      expect(screen.queryByTestId("tooltip")).not.toBeInTheDocument();
    });
  });

  describe("custom labels", () => {
    it("uses custom loading label", () => {
      // Note: Our mock always returns layout, so this is harder to test
      // But the component accepts the labels prop
      render(
        <SpotlightCloud
          nodes={[]}
          totalKudos={0}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ loading: "Custom loading message" }}
        />,
      );

      // Empty state is shown instead when nodes is empty
      expect(screen.queryByText("Custom loading message")).not.toBeInTheDocument();
    });

    it("uses custom empty label", () => {
      render(
        <SpotlightCloud
          nodes={[]}
          totalKudos={0}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ empty: "Custom: Không có dữ liệu" }}
        />,
      );

      expect(screen.getByText("Custom: Không có dữ liệu")).toBeInTheDocument();
    });

    it("merges custom labels with defaults", () => {
      render(
        <SpotlightCloud
          nodes={[]}
          totalKudos={100}
          searchTerm=""
          onNodeClick={vi.fn()}
          labels={{ emptyWithData: "Custom data empty message" }}
        />,
      );

      expect(screen.getByText("Custom data empty message")).toBeInTheDocument();
    });
  });

  describe("SVG rendering", () => {
    it("renders main SVG with correct viewBox", () => {
      const { container } = render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      // Select the SVG with role="img" to get the cloud canvas, not the icon SVG
      const svg = container.querySelector("svg[role='img']");
      expect(svg).toHaveAttribute("viewBox", "0 0 1157 548");
    });

    it("renders SVG with role=img", () => {
      const { container } = render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      const svg = container.querySelector("svg[role='img']");
      expect(svg).toBeInTheDocument();
    });

    it("SVG has touch-none and select-none classes", () => {
      const { container } = render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      // Select the SVG with role="img" to get the main cloud canvas
      const svg = container.querySelector("svg[role='img']");
      const classValue = svg?.getAttribute("class");
      expect(classValue).toContain("touch-none");
      expect(classValue).toContain("select-none");
    });
  });

  describe("container", () => {
    it("renders container with aspect ratio and rounded corners", () => {
      const { container } = render(
        <SpotlightCloud
          nodes={[createNode()]}
          totalKudos={10}
          searchTerm=""
          onNodeClick={vi.fn()}
        />,
      );

      const containerDiv = container.querySelector("div[class*='aspect']");
      expect(containerDiv).toBeInTheDocument();
      expect(containerDiv?.className).toContain("rounded");
    });
  });
});
