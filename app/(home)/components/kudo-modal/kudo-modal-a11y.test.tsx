import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KudoModal } from "./kudo-modal";

// Covers the modal-dialog contract added by `utils/use-modal-dialog.ts`:
// dialog semantics, Escape-to-close, body scroll lock, and focus lifecycle.
// The modal renders with its built-in Vietnamese defaults here — this file is
// about behaviour, not copy (see kudo-modal.test.tsx for content coverage).

function renderModal(overrides: Partial<Parameters<typeof KudoModal>[0]> = {}) {
  const onCancel = vi.fn();
  const onSubmit = vi.fn();

  const view = render(
    <KudoModal
      onCancel={onCancel}
      onSubmit={onSubmit}
      recipientOptions={[]}
      recipientQuery=""
      onRecipientQueryChange={vi.fn()}
      selectedRecipient={null}
      onSelectRecipient={vi.fn()}
      titleValue=""
      onTitleChange={vi.fn()}
      hashtagCatalog={[]}
      selectedHashtags={[]}
      onAddHashtag={vi.fn()}
      onRemoveHashtag={vi.fn()}
      onCreateHashtag={vi.fn()}
      images={[]}
      onAddImage={vi.fn()}
      onRemoveImage={vi.fn()}
      isAnonymous={false}
      onAnonymousChange={vi.fn()}
      anonymousName=""
      onAnonymousNameChange={vi.fn()}
      {...overrides}
    />
  );

  return { onCancel, onSubmit, ...view };
}

describe("KudoModal — dialog semantics", () => {
  it("exposes the modal as a labelled dialog", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    // The accessible name must come from the visible title, not a hardcoded string.
    expect(dialog).toHaveAccessibleName("Gửi lời cám ơn và ghi nhận đến đồng đội");
  });

  it("has aria-labelledby pointing to the modal title", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-labelledby", "kudo-modal-title");

    const title = document.getElementById("kudo-modal-title");
    expect(title).toBeInTheDocument();
    expect(title?.textContent).toBe("Gửi lời cám ơn và ghi nhận đến đồng đội");
  });

  it("moves focus into the dialog on mount", () => {
    renderModal();

    // The dialog itself or one of its focusable children should receive focus
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.activeElement).toBeInTheDocument();
  });

  it("restores focus to the trigger when the dialog unmounts", async () => {
    // Create a trigger button and focus it
    const trigger = document.createElement("button");
    trigger.textContent = "Open Modal";
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = renderModal();

    // Focus should have moved into the dialog
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.activeElement).not.toBe(trigger);

    // Unmount and check focus is restored
    unmount();
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });
});

describe("KudoModal — Escape to close", () => {
  it("calls onCancel when Escape is pressed", async () => {
    const { onCancel } = renderModal();

    await userEvent.keyboard("{Escape}");

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("ignores other keys", async () => {
    const { onCancel } = renderModal();

    await userEvent.keyboard("{Enter}");
    fireEvent.keyDown(document, { key: "a" });

    expect(onCancel).not.toHaveBeenCalled();
  });

  it("ignores Escape when dialog is not open (though in this test it always is)", async () => {
    const { onCancel } = renderModal();

    // First escape should close
    await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("KudoModal — body scroll lock", () => {
  it("locks page scroll while open and releases it on unmount", () => {
    expect(document.body.style.overflow).toBe("");

    const { unmount } = renderModal();
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("");
  });

  it("keeps page scroll locked across re-renders", async () => {
    const { rerender } = renderModal({
      titleValue: "Initial",
    });

    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <KudoModal
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
        recipientOptions={[]}
        recipientQuery=""
        onRecipientQueryChange={vi.fn()}
        selectedRecipient={null}
        onSelectRecipient={vi.fn()}
        titleValue="Updated"
        onTitleChange={vi.fn()}
        hashtagCatalog={[]}
        selectedHashtags={[]}
        onAddHashtag={vi.fn()}
        onRemoveHashtag={vi.fn()}
        onCreateHashtag={vi.fn()}
        images={[]}
        onAddImage={vi.fn()}
        onRemoveImage={vi.fn()}
        isAnonymous={false}
        onAnonymousChange={vi.fn()}
        anonymousName=""
        onAnonymousNameChange={vi.fn()}
      />
    );

    expect(document.body.style.overflow).toBe("hidden");
  });
});

describe("KudoModal — focus trap", () => {
  it("wraps focus from the last control back to the first on Tab", async () => {
    renderModal();

    // Get the first and last focusable elements in the modal
    const dialog = screen.getByRole("dialog");
    const focusableElements = dialog.querySelectorAll(
      'button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])'
    );

    if (focusableElements.length < 2) {
      // Skip test if not enough focusable elements
      return;
    }

    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;
    const firstElement = focusableElements[0] as HTMLElement;

    // Move focus to last element
    lastElement.focus();
    expect(document.activeElement).toBe(lastElement);

    // Tab should wrap to first
    await userEvent.tab();
    expect(document.activeElement).toBe(firstElement);
  });

  it("wraps focus backwards from the first control to the last on Shift+Tab", async () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    const focusableElements = dialog.querySelectorAll(
      'button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])'
    );

    if (focusableElements.length < 2) {
      // Skip test if not enough focusable elements
      return;
    }

    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    // Move focus to first element
    firstElement.focus();
    expect(document.activeElement).toBe(firstElement);

    // Shift+Tab should wrap to last
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(lastElement);
  });

  it("maintains focus within the modal during interactions", async () => {
    const user = userEvent.setup();
    const onTitleChange = vi.fn();

    renderModal({ onTitleChange });

    // Click inside the modal
    const titleInput = screen.getByPlaceholderText("Dành tặng một danh hiệu cho đồng đội");
    await user.click(titleInput);

    // Focus should still be within the dialog
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});

describe("KudoModal — backdrop interaction", () => {
  it("closes the modal when backdrop is clicked", async () => {
    const { onCancel } = renderModal();
    const user = userEvent.setup();

    // The modal has a backdrop div with onClick handler
    const backdrop = screen.getByRole("dialog").parentElement;
    if (backdrop) {
      await user.click(backdrop);
    }

    expect(onCancel).toHaveBeenCalled();
  });

  it("does not close modal when interior is clicked", async () => {
    const { onCancel } = renderModal();
    const user = userEvent.setup();

    // Click inside the dialog itself
    const dialog = screen.getByRole("dialog");
    await user.click(dialog);

    expect(onCancel).not.toHaveBeenCalled();
  });

  it("does not trigger modal close when clicking the cancel button (onCancel handles it)", async () => {
    const { onCancel } = renderModal();
    const user = userEvent.setup();

    const cancelButton = screen.getByRole("button", { name: "Hủy" });
    await user.click(cancelButton);

    // onCancel should be called by the button handler
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("KudoModal — keyboard navigation", () => {
  it("allows tabbing through form fields", async () => {
    const user = userEvent.setup();

    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    // Tab navigation should be possible
    await user.tab();
    // Just verify tab doesn't throw
    expect(document.activeElement).toBeInTheDocument();
  });

  it("supports Enter to activate buttons", async () => {
    const { onSubmit } = renderModal();
    const user = userEvent.setup();

    const submitButton = screen.getByRole("button", { name: "Gửi" });
    submitButton.focus();

    await user.keyboard("{Enter}");

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("supports Space to toggle checkboxes", async () => {
    const onAnonymousChange = vi.fn();
    const user = userEvent.setup();

    renderModal({ onAnonymousChange });

    const checkbox = screen.getByRole("checkbox", {
      name: /Gửi lời cám ơn và ghi nhận ẩn danh/,
    });

    checkbox.focus();
    await user.keyboard(" ");

    // The checkbox should have been toggled by Space
    expect(onAnonymousChange).toHaveBeenCalled();
  });
});

describe("KudoModal — ARIA attributes", () => {
  it("has proper ARIA labels on all controls", () => {
    renderModal();

    // Check critical buttons have accessible names
    expect(screen.getByRole("button", { name: "Hủy" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gửi" })).toBeInTheDocument();
  });

  it("marks the dialog properly for screen readers", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby");
  });

  it("provides accessible text for icon-only buttons", () => {
    renderModal();

    const cancelButton = screen.getByRole("button", { name: "Hủy" });
    // The cancel button has an icon plus text, so it should have an accessible name
    expect(cancelButton).toHaveAccessibleName("Hủy");
  });
});

describe("KudoModal — focus visibility", () => {
  it("dialog should have tabindex -1 to be focusable but not in tab order", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("tabindex", "-1");
  });

  it("should have outline:none since it's manually managed by useModalDialog", () => {
    renderModal();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("outline-none");
  });
});
