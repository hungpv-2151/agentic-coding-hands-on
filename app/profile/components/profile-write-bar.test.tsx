import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileWriteBar } from "./profile-write-bar";

describe("ProfileWriteBar", () => {
  it("renders the placeholder text as a button, not a text field", () => {
    render(<ProfileWriteBar placeholder="Gửi Kudo cho Huỳnh Dương Xuân Nhật" onWriteClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: /Gửi Kudo cho Huỳnh Dương Xuân Nhật/i });
    expect(button).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("calls onWriteClick when clicked", async () => {
    const onWriteClick = vi.fn();
    render(<ProfileWriteBar placeholder="Viết Kudo" onWriteClick={onWriteClick} />);
    await userEvent.click(screen.getByRole("button", { name: /Viết Kudo/i }));
    expect(onWriteClick).toHaveBeenCalledOnce();
  });
});
