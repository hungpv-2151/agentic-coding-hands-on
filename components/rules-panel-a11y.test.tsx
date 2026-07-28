import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RulesPanel } from "./rules-panel";

// Covers the modal-dialog contract added by `utils/use-modal-dialog.ts`:
// dialog semantics, Escape-to-close, body scroll lock, and focus lifecycle.
// The panel renders with its built-in Vietnamese defaults here — this file is
// about behaviour, not copy (see rules-panel.test.tsx for content coverage).

function renderPanel(overrides: Partial<Parameters<typeof RulesPanel>[0]> = {}) {
  const onClose = vi.fn();
  const onWriteKudos = vi.fn();
  const view = render(<RulesPanel onClose={onClose} onWriteKudos={onWriteKudos} {...overrides} />);
  return { onClose, onWriteKudos, ...view };
}

describe("RulesPanel — dialog semantics", () => {
  it("exposes the panel as a labelled modal dialog", () => {
    renderPanel();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    // The accessible name must come from the visible title, not a hardcoded string.
    expect(dialog).toHaveAccessibleName("Thể lệ");
  });

  it("moves focus into the dialog on mount", () => {
    renderPanel();

    expect(document.activeElement).toBe(screen.getByRole("dialog"));
  });

  it("restores focus to the trigger when the dialog unmounts", async () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Thể lệ";
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = renderPanel();
    expect(document.activeElement).not.toBe(trigger);

    unmount();
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });
});

describe("RulesPanel — Escape to close", () => {
  it("calls onClose when Escape is pressed", async () => {
    const { onClose } = renderPanel();

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ignores other keys", async () => {
    const { onClose } = renderPanel();

    await userEvent.keyboard("{Enter}");
    fireEvent.keyDown(document, { key: "a" });

    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("RulesPanel — body scroll lock", () => {
  it("locks page scroll while open and releases it on unmount", () => {
    expect(document.body.style.overflow).toBe("");

    const { unmount } = renderPanel();
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("");
  });
});

describe("RulesPanel — focus trap", () => {
  it("wraps focus from the last control back to the first on Tab", async () => {
    renderPanel();

    const closeButton = screen.getByRole("button", { name: "Đóng" });
    const writeKudosButton = screen.getByRole("button", { name: "Viết KUDOS" });

    writeKudosButton.focus();
    await userEvent.tab();

    expect(document.activeElement).toBe(closeButton);
  });

  it("wraps focus backwards from the first control to the last on Shift+Tab", async () => {
    renderPanel();

    const closeButton = screen.getByRole("button", { name: "Đóng" });
    const writeKudosButton = screen.getByRole("button", { name: "Viết KUDOS" });

    closeButton.focus();
    await userEvent.tab({ shift: true });

    expect(document.activeElement).toBe(writeKudosButton);
  });

  it("skips the disabled 'Viết KUDOS' button when cycling focus", async () => {
    renderPanel({ writeKudosDisabled: true });

    const closeButton = screen.getByRole("button", { name: "Đóng" });
    closeButton.focus();

    // "Đóng" is the only enabled control, so Tab must land back on it.
    await userEvent.tab();

    expect(document.activeElement).toBe(closeButton);
  });
});
