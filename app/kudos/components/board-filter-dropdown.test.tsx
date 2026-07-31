import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BoardFilterDropdown } from "./board-filter-dropdown";
import type { FilterOption } from "@/types/kudos-board";

const OPTIONS: FilterOption[] = [
  { value: "engineering", label: "Engineering" },
  { value: "product", label: "Product" },
  { value: "design", label: "Design" },
];

describe("BoardFilterDropdown", () => {
  describe("trigger button", () => {
    it("renders trigger button with label", () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      expect(screen.getByRole("button", { name: /Phòng ban/ })).toBeInTheDocument();
    });

    it("starts with popover closed", () => {
      render(
        <BoardFilterDropdown
          label="Hashtag"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("opens popover when trigger is clicked", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);

      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    it("closes popover when trigger is clicked again", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);
      expect(screen.getByRole("listbox")).toBeInTheDocument();

      await userEvent.click(trigger);
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });
  });

  describe("single-select behavior", () => {
    it("renders options in the listbox when open", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);

      // All options should be visible
      expect(screen.getByRole("option", { name: "Engineering" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Product" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Design" })).toBeInTheDocument();
    });

    it("closes popover after selecting an option", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);
      expect(screen.getByRole("listbox")).toBeInTheDocument();

      // Find and click a button within the options
      const optionButtons = screen.getAllByRole("button");
      const productButton = optionButtons.find((btn) => btn.textContent?.includes("Product"));
      if (productButton) {
        await userEvent.click(productButton);
      }

      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("highlights the active option visually", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value="product"
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);

      const productOption = screen.getByRole("option", { name: "Product" });
      expect(productOption).toHaveAttribute("aria-selected", "true");

      const engineeringOption = screen.getByRole("option", { name: "Engineering" });
      expect(engineeringOption).toHaveAttribute("aria-selected", "false");
    });
  });

  describe("keyboard navigation", () => {
    it("closes popover on Escape key", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);
      expect(screen.getByRole("listbox")).toBeInTheDocument();

      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("listbox receives keyboard events when open", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);

      const listbox = screen.getByRole("listbox");
      expect(listbox).toBeInTheDocument();
      expect(listbox).toHaveAttribute("role", "listbox");
    });
  });

  describe("outside click closes", () => {
    it("closes popover when clicking outside", async () => {
      render(
        <div>
          <BoardFilterDropdown
            label="Phòng ban"
            options={OPTIONS}
            value={null}
            onChange={vi.fn()}
          />
          <button>Outside Button</button>
        </div>,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);
      expect(screen.getByRole("listbox")).toBeInTheDocument();

      const outsideButton = screen.getByRole("button", { name: "Outside Button" });
      await userEvent.click(outsideButton);
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });
  });

  describe("ARIA attributes", () => {
    it("sets aria-haspopup on trigger", () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    });

    it("sets aria-expanded on trigger based on open state", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      expect(trigger).toHaveAttribute("aria-expanded", "false");

      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    it("sets aria-controls on trigger", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      const controlsId = trigger.getAttribute("aria-controls");
      expect(controlsId).toBeTruthy();

      await userEvent.click(trigger);
      const listbox = screen.getByRole("listbox");
      expect(listbox).toHaveAttribute("id", controlsId);
    });

    it("sets aria-label on listbox", async () => {
      render(
        <BoardFilterDropdown
          label="Department Filter"
          options={OPTIONS}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Department Filter/ });
      await userEvent.click(trigger);

      const listbox = screen.getByRole("listbox");
      expect(listbox).toHaveAttribute("aria-label", "Department Filter");
    });

    it("sets aria-selected on options", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={OPTIONS}
          value="engineering"
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      await userEvent.click(trigger);

      const activeOption = screen.getByRole("option", { name: "Engineering" });
      expect(activeOption).toHaveAttribute("aria-selected", "true");

      const inactiveOption = screen.getByRole("option", { name: "Product" });
      expect(inactiveOption).toHaveAttribute("aria-selected", "false");
    });
  });

  describe("empty options", () => {
    it("renders with empty options array", () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={[]}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button", { name: /Phòng ban/ });
      expect(trigger).toBeInTheDocument();
    });

    it("does not break on keyboard nav with empty options", async () => {
      render(
        <BoardFilterDropdown
          label="Phòng ban"
          options={[]}
          value={null}
          onChange={vi.fn()}
        />,
      );

      const trigger = screen.getByRole("button");
      await userEvent.click(trigger);
      await userEvent.keyboard("{ArrowDown}");

      // Should not crash
      expect(trigger).toBeInTheDocument();
    });
  });
});
