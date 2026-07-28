import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RulesPanelFooter } from "./rules-panel-footer";

describe("RulesPanelFooter", () => {
  // TC_THELE_GUI_002: Button styling
  it("TC_THELE_GUI_002: Should render Đóng as secondary outlined button and Viết KUDOS as primary gold", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const closeButton = screen.getByText("Đóng") as HTMLButtonElement;
    const writeKudosButton = screen.getByText("Viết KUDOS") as HTMLButtonElement;

    // Close button: secondary with border
    expect(closeButton).toHaveClass("border");
    expect(closeButton).toHaveClass("bg-gold/10");

    // Write KUDOS button: primary gold
    expect(writeKudosButton).toHaveClass("bg-gold");
  });

  // TC_THELE_GUI_003: Disabled button rendering
  it("TC_THELE_GUI_003: Should render Viết KUDOS button as disabled when writeKudosDisabled is true", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
        writeKudosDisabled={true}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS") as HTMLButtonElement;
    expect(writeKudosButton).toBeDisabled();
    expect(writeKudosButton).toHaveClass("disabled:opacity-40");
    expect(writeKudosButton).toHaveClass("disabled:pointer-events-none");
  });

  // TC_THELE_FUN_003: Close button click
  it("Should call onClose when Đóng button is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const closeButton = screen.getByText("Đóng");
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // TC_THELE_FUN_004: Write KUDOS button click
  it("Should call onWriteKudos when Viết KUDOS button is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS");
    await user.click(writeKudosButton);

    expect(onWriteKudos).toHaveBeenCalledTimes(1);
  });

  // TC_THELE_FUN_005: Disabled button rejects clicks
  it("TC_THELE_FUN_005: Should not call onWriteKudos when disabled button is clicked", async () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();
    const user = userEvent.setup();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
        writeKudosDisabled={true}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS");
    await user.click(writeKudosButton);

    expect(onWriteKudos).not.toHaveBeenCalled();
  });

  // TC_THELE_GUI_004: Hover styling (verify classes exist)
  it("TC_THELE_GUI_004: Should have hover styling classes on both buttons", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const closeButton = screen.getByText("Đóng");
    const writeKudosButton = screen.getByText("Viết KUDOS");

    // Both buttons should have hover classes
    expect(closeButton).toHaveClass("hover:border-gold");
    expect(closeButton).toHaveClass("hover:bg-gold/20");

    expect(writeKudosButton).toHaveClass("hover:bg-white");
    expect(writeKudosButton).toHaveClass("hover:shadow-[0_4px_10px_0_rgba(0,0,0,0.25)]");
  });

  // Buttons should have icons
  it("Should render buttons with icons", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    const { container } = render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    // Each button should contain an SVG icon
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(2); // Close icon + Pen icon
  });

  // Test custom labels
  it("Should render custom labels", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanelFooter
        closeLabel="Close Custom"
        writeKudosLabel="Write Custom"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    expect(screen.getByText("Close Custom")).toBeInTheDocument();
    expect(screen.getByText("Write Custom")).toBeInTheDocument();
  });

  // Test default disabled value
  it("Should render Viết KUDOS as enabled by default", () => {
    const onClose = vi.fn();
    const onWriteKudos = vi.fn();

    render(
      <RulesPanelFooter
        closeLabel="Đóng"
        writeKudosLabel="Viết KUDOS"
        onClose={onClose}
        onWriteKudos={onWriteKudos}
      />
    );

    const writeKudosButton = screen.getByText("Viết KUDOS") as HTMLButtonElement;
    expect(writeKudosButton).not.toBeDisabled();
  });
});
