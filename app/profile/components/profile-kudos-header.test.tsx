import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProfileKudosHeader } from "./profile-kudos-header";

describe("ProfileKudosHeader", () => {
  it("renders the eyebrow and title", () => {
    render(<ProfileKudosHeader eyebrow="Sun* Annual Awards 2025" title="KUDOS" />);
    expect(screen.getByText("Sun* Annual Awards 2025")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "KUDOS" })).toBeInTheDocument();
  });

  it("renders children (the direction dropdown) next to the title", () => {
    render(
      <ProfileKudosHeader eyebrow="Sun* Annual Awards 2025" title="KUDOS">
        <button type="button">Đã gửi (5)</button>
      </ProfileKudosHeader>,
    );
    expect(screen.getByRole("button", { name: "Đã gửi (5)" })).toBeInTheDocument();
  });

  it("renders with no children when none are given", () => {
    const { container } = render(<ProfileKudosHeader eyebrow="Sun* Annual Awards 2025" title="KUDOS" />);
    expect(container.querySelector("button")).not.toBeInTheDocument();
  });
});
