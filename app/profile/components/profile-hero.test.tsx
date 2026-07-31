import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProfileHero } from "./profile-hero";

describe("ProfileHero", () => {
  it("renders the name, department and hero-tier badge", () => {
    render(
      <ProfileHero
        fullName="Huỳnh Dương Xuân Nhật"
        department="CEVC3"
        // Any URL will do — `next/image` is stubbed in vitest.setup.ts, so nothing is
        // fetched. Deliberately NOT a real asset: a sample avatar existing only to be
        // named here would be an unused file in `public/`, served to anyone who guessed
        // its path, for no benefit.
        avatarUrl="https://example.test/avatar.png"
        heroTier="legend-hero"
        hoaThi={2}
      />,
    );
    expect(screen.getByRole("heading", { name: "Huỳnh Dương Xuân Nhật" })).toBeInTheDocument();
    expect(screen.getByText("CEVC3")).toBeInTheDocument();
    expect(screen.getByAltText("legend-hero")).toBeInTheDocument();
  });

  it("omits the department span when null, without throwing", () => {
    render(
      <ProfileHero
        fullName="Huỳnh Dương Xuân Nhật"
        department={null}
        avatarUrl={null}
        heroTier={null}
        hoaThi={0}
      />,
    );
    expect(screen.getByRole("heading")).toBeInTheDocument();
    expect(screen.queryByText("CEVC3")).not.toBeInTheDocument();
  });

  it("renders a placeholder circle instead of an avatar <img> when avatarUrl is null", () => {
    render(<ProfileHero fullName="Ẩn danh" department={null} avatarUrl={null} heroTier={null} hoaThi={0} />);
    // The keyvisual banner is still an <img> (next/image); only the avatar photo is conditional.
    expect(screen.queryByAltText("Ẩn danh")).not.toBeInTheDocument();
  });

  it("renders 0 hoa-thị stars (no stars) when hoaThi is 0", () => {
    const { container } = render(
      <ProfileHero fullName="Ẩn danh" department={null} avatarUrl={null} heroTier={null} hoaThi={0} />,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(0);
  });

  it("renders hoaThi stars as svg icons when count > 0", () => {
    const { container } = render(
      <ProfileHero fullName="Ẩn danh" department={null} avatarUrl={null} heroTier={null} hoaThi={3} />,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(3);
  });
});
