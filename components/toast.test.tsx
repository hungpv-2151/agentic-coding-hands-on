import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { Toast } from "./toast";

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function renderToast(props: Partial<React.ComponentProps<typeof Toast>> = {}) {
    const onDismiss = vi.fn();
    render(
      <Toast
        message="Chỉ tài khoản email @sun-asterisk.com mới được đăng nhập."
        dismissLabel="Đóng thông báo"
        onDismiss={onDismiss}
        {...props}
      />,
    );
    return { onDismiss };
  }

  it("announces itself assertively for an error", () => {
    renderToast();
    const toast = screen.getByRole("alert");
    expect(toast).toHaveAttribute("aria-live", "assertive");
    expect(toast).toHaveTextContent("Chỉ tài khoản email @sun-asterisk.com mới được đăng nhập.");
  });

  it("uses the politer status role for an informational tone", () => {
    renderToast({ tone: "info" });
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  });

  it("auto-dismisses after the timeout", () => {
    const { onDismiss } = renderToast();
    expect(screen.getByRole("alert")).toBeInTheDocument();

    act(() => void vi.advanceTimersByTime(8000));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("does not vanish mid-read while hovered", () => {
    const { onDismiss } = renderToast();

    // Pausing is the whole point: an 8s timer is short for a two-line message
    // in a second language.
    act(() => screen.getByRole("alert").dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    act(() => void vi.advanceTimersByTime(20000));

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("can be dismissed immediately via the close button", () => {
    const { onDismiss } = renderToast();

    // fireEvent rather than userEvent: userEvent's own internal delays deadlock
    // against the fake timers this suite installs for the auto-dismiss cases.
    fireEvent.click(screen.getByRole("button", { name: "Đóng thông báo" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
