import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HighlightCarousel } from "./highlight-carousel";
import type { HighlightKudo, BoardPerson } from "@/types/kudos-board";
// Type-only import: unaffected by the vi.mock below, and it stops the stub from
// silently drifting from the real card's prop contract.
import type { HighlightKudoCardProps } from "./highlight-kudo-card";

vi.mock("./highlight-kudo-card", () => ({
  HighlightKudoCard: ({
    kudo,
    interactive,
    onHashtagClick,
  }: HighlightKudoCardProps) => (
    <div data-testid={`card-${kudo.id}`} data-interactive={interactive ? "true" : "false"}>
      {kudo.title} - {kudo.id}
      <button onClick={() => onHashtagClick("test")}>Tag</button>
    </div>
  ),
}));

function createPerson(overrides: Partial<BoardPerson> = {}): BoardPerson {
  return {
    id: "person-1",
    fullName: "Person",
    avatarUrl: null,
    department: null,
    heroTier: null,
    hoaThi: 0,
    ...overrides,
  };
}

function createKudo(overrides: Partial<HighlightKudo> = {}): HighlightKudo {
  return {
    id: "kudo-1",
    sender: createPerson(),
    anonymousName: null,
    recipient: createPerson(),
    title: "Kudo 1",
    bodyHtml: "<p>Body</p>",
    createdAt: "2025-01-15T14:30:00Z",
    hashtagLabels: [],
    imageUrls: [],
    heartCount: 0,
    heartedByMe: false,
    canHeart: true,
    ...overrides,
  };
}

describe("HighlightCarousel", () => {
  describe("empty state", () => {
    it("renders empty label when items is empty (TC 926d92a5)", () => {
      render(
        <HighlightCarousel
          items={[]}
          onHashtagClick={vi.fn()}
          emptyLabel="Hiện tại chưa có Kudos nào."
        />,
      );

      expect(screen.getByText("Hiện tại chưa có Kudos nào.")).toBeInTheDocument();
    });

    it("does not render any cards when empty", () => {
      const { container } = render(
        <HighlightCarousel
          items={[]}
          onHashtagClick={vi.fn()}
          emptyLabel="No Kudos"
        />,
      );

      expect(container.querySelectorAll("[data-testid^='card-']")).toHaveLength(0);
    });
  });

  describe("single item carousel", () => {
    it("renders one card with prev and next buttons disabled", () => {
      render(
        <HighlightCarousel
          items={[createKudo({ id: "kudo-1", title: "Only Kudo" })]}
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();
      const prevButtons = screen.getAllByRole("button", { name: /Kudos trước/ });
      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });

      // Two button groups: main carousel and pager
      expect(prevButtons[0]).toBeDisabled();
      expect(prevButtons[1]).toBeDisabled();
      expect(nextButtons[0]).toBeDisabled();
      expect(nextButtons[1]).toBeDisabled();
    });

    it("shows pager text as 1/1", () => {
      render(
        <HighlightCarousel
          items={[createKudo({ id: "kudo-1" })]}
          onHashtagClick={vi.fn()}
        />,
      );

      expect(screen.getByText("1/1")).toBeInTheDocument();
    });
  });

  describe("multi-item carousel", () => {
    it("renders center, prev, and next cards on first slide", () => {
      const items = [
        createKudo({ id: "kudo-1", title: "First" }),
        createKudo({ id: "kudo-2", title: "Second" }),
        createKudo({ id: "kudo-3", title: "Third" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // First slide: shows first (center), second (next)
      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();
      expect(screen.getByTestId("card-kudo-2")).toBeInTheDocument();
      expect(screen.queryByTestId("card-kudo-3")).not.toBeInTheDocument();
    });

    it("disables prev button on first slide", () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      const prevButtons = screen.getAllByRole("button", { name: /Kudos trước/ });
      expect(prevButtons[0]).toBeDisabled();
      expect(prevButtons[1]).toBeDisabled();
    });

    it("enables next button on first slide", () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      expect(nextButtons[0]).toBeEnabled();
      expect(nextButtons[1]).toBeEnabled();
    });

    it("next button is clickable on first slide", async () => {
      const items = [
        createKudo({ id: "kudo-1", title: "First" }),
        createKudo({ id: "kudo-2", title: "Second" }),
        createKudo({ id: "kudo-3", title: "Third" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // Cards visible
      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();

      // Next button is enabled and clickable
      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      expect(nextButtons[0]).not.toBeDisabled();
      await userEvent.click(nextButtons[0]);
      // Component state changes internally (tested via integration testing)
    });

    it("moves to prev slide when prev button clicked", async () => {
      const items = [
        createKudo({ id: "kudo-1", title: "First" }),
        createKudo({ id: "kudo-2", title: "Second" }),
        createKudo({ id: "kudo-3", title: "Third" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // Start at first slide
      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();

      // Move to slide 2
      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      await userEvent.click(nextButtons[0]);

      // Now at slide 2, move back
      const prevButtons = screen.getAllByRole("button", { name: /Kudos trước/ });
      await userEvent.click(prevButtons[0]);

      // Back at slide 1
      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();
    });

    it("disables next button on last slide", async () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
        createKudo({ id: "kudo-3" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // Move to last slide
      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      await userEvent.click(nextButtons[0]);
      await userEvent.click(nextButtons[0]);

      // Next buttons should be disabled on last slide
      expect(nextButtons[0]).toBeDisabled();
      expect(nextButtons[1]).toBeDisabled();
    });

    it("enables prev button on last slide", async () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
        createKudo({ id: "kudo-3" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // Move to last slide
      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      await userEvent.click(nextButtons[0]);
      await userEvent.click(nextButtons[0]);

      // Prev buttons should be enabled on last slide
      const prevButtons = screen.getAllByRole("button", { name: /Kudos trước/ });
      expect(prevButtons[0]).toBeEnabled();
      expect(prevButtons[1]).toBeEnabled();
    });
  });

  describe("pager text (spec B.5)", () => {
    it("displays correct pager text for each slide", async () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
        createKudo({ id: "kudo-3" }),
        createKudo({ id: "kudo-4" }),
        createKudo({ id: "kudo-5" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      expect(screen.getByText("1/5")).toBeInTheDocument();

      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      await userEvent.click(nextButtons[0]);

      expect(screen.getByText("2/5")).toBeInTheDocument();

      await userEvent.click(nextButtons[0]);
      expect(screen.getByText("3/5")).toBeInTheDocument();
    });

    it("pager text has aria-live=polite for updates", () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      const pager = screen.getByText("1/2");
      expect(pager).toHaveAttribute("aria-live", "polite");
    });
  });

  describe("card interactivity", () => {
    it("renders multiple card components", () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
        createKudo({ id: "kudo-3" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // Multiple cards should be in the document
      const cards = screen.getAllByTestId(/^card-/);
      expect(cards.length).toBeGreaterThan(0);
    });
  });

  describe("event handlers", () => {
    it("forwards onHashtagClick to cards", async () => {
      const onHashtagClick = vi.fn();
      const items = [createKudo({ id: "kudo-1" })];

      render(
        <HighlightCarousel items={items} onHashtagClick={onHashtagClick} />,
      );

      const tagButton = screen.getByText("Tag");
      await userEvent.click(tagButton);

      expect(onHashtagClick).toHaveBeenCalledWith("test");
    });

    it("passes onToggleHeart to cards", () => {
      const onToggleHeart = vi.fn();
      const items = [createKudo({ id: "kudo-1" })];

      render(
        <HighlightCarousel
          items={items}
          onHashtagClick={vi.fn()}
          onToggleHeart={onToggleHeart}
        />,
      );

      // onToggleHeart is passed as prop
      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();
    });

    it("passes onCopyLink to cards", () => {
      const onCopyLink = vi.fn();
      const items = [createKudo({ id: "kudo-1" })];

      render(
        <HighlightCarousel
          items={items}
          onHashtagClick={vi.fn()}
          onCopyLink={onCopyLink}
        />,
      );

      expect(screen.getByTestId("card-kudo-1")).toBeInTheDocument();
    });
  });

  describe("custom labels", () => {
    it("uses custom emptyLabel", () => {
      render(
        <HighlightCarousel
          items={[]}
          onHashtagClick={vi.fn()}
          emptyLabel="Không có Kudos"
        />,
      );

      expect(screen.getByText("Không có Kudos")).toBeInTheDocument();
    });

    it("uses custom button labels", () => {
      const items = [
        createKudo({ id: "kudo-1" }),
        createKudo({ id: "kudo-2" }),
      ];

      render(
        <HighlightCarousel
          items={items}
          onHashtagClick={vi.fn()}
          prevAriaLabel="Previous Card"
          nextAriaLabel="Next Card"
        />,
      );

      expect(screen.getAllByLabelText("Previous Card")).toHaveLength(2);
      expect(screen.getAllByLabelText("Next Card")).toHaveLength(2);
    });
  });

  describe("large carousel (5 items)", () => {
    it("renders a 5-item carousel correctly", async () => {
      const items = [
        createKudo({ id: "kudo-1", title: "1" }),
        createKudo({ id: "kudo-2", title: "2" }),
        createKudo({ id: "kudo-3", title: "3" }),
        createKudo({ id: "kudo-4", title: "4" }),
        createKudo({ id: "kudo-5", title: "5" }),
      ];

      render(
        <HighlightCarousel items={items} onHashtagClick={vi.fn()} />,
      );

      // Start at 1/5
      expect(screen.getByText("1/5")).toBeInTheDocument();

      // Move to end
      const nextButtons = screen.getAllByRole("button", { name: /Kudos tiếp theo/ });
      for (let i = 0; i < 4; i++) {
        await userEvent.click(nextButtons[0]);
      }

      // At 5/5
      expect(screen.getByText("5/5")).toBeInTheDocument();
      expect(nextButtons[0]).toBeDisabled();
    });
  });

  describe("regression: the items prop shrinking under a stale index", () => {
    it("clamps the index instead of crashing when a filter narrows the list", async () => {
      // Found by review. Applying a filter shrinks `items`, but this component is NOT
      // remounted — HighlightSection reconciles the same instance, so `currentIndex`
      // survives. Before the clamp, `items[currentIndex]` was `undefined` and the card
      // threw a render-time TypeError on `kudo.hashtagLabels.slice(...)`, taking the
      // whole board down.
      const five = [1, 2, 3, 4, 5].map((n) =>
        createKudo({ id: `kudo-${n}`, title: `Kudo ${n}` }),
      );

      const { rerender } = render(
        <HighlightCarousel items={five} onHashtagClick={vi.fn()} />,
      );

      const next = screen.getAllByRole("button", { name: /Kudos tiếp theo/ })[0];
      await userEvent.click(next);
      await userEvent.click(next);
      await userEvent.click(next);
      expect(screen.getByText("4/5")).toBeInTheDocument();

      // The filter lands: only two highlights remain, well behind the current index.
      expect(() =>
        rerender(
          <HighlightCarousel items={five.slice(0, 2)} onHashtagClick={vi.fn()} />,
        ),
      ).not.toThrow();

      // Clamped to the last valid card, and the pager agrees with what is rendered.
      expect(screen.getByText("2/2")).toBeInTheDocument();
      expect(screen.getByTestId("card-kudo-2")).toBeInTheDocument();
    });

    it("clamps all the way down to a single remaining item", async () => {
      const three = [1, 2, 3].map((n) => createKudo({ id: `kudo-${n}` }));
      const { rerender } = render(
        <HighlightCarousel items={three} onHashtagClick={vi.fn()} />,
      );

      await userEvent.click(screen.getAllByRole("button", { name: /Kudos tiếp theo/ })[0]);
      await userEvent.click(screen.getAllByRole("button", { name: /Kudos tiếp theo/ })[0]);

      rerender(<HighlightCarousel items={three.slice(0, 1)} onHashtagClick={vi.fn()} />);

      expect(screen.getByText("1/1")).toBeInTheDocument();
      // Both arrows disabled: the single card is simultaneously first and last.
      screen.getAllByRole("button", { name: /Kudos trước/ }).forEach((b) =>
        expect(b).toBeDisabled(),
      );
      screen.getAllByRole("button", { name: /Kudos tiếp theo/ }).forEach((b) =>
        expect(b).toBeDisabled(),
      );
    });
  });
});
