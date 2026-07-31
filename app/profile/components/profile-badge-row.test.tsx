import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProfileBadgeRow } from "./profile-badge-row";
import { PROFILE_BADGE_SLUGS } from "@/types/profile";

function allLocked() {
  return PROFILE_BADGE_SLUGS.map((slug) => ({ slug, unlocked: false }));
}

describe("ProfileBadgeRow", () => {
  it("renders the heading and 6 badge circles", () => {
    const { container } = render(
      <ProfileBadgeRow heading="Bộ sưu tập icon của tôi" badges={allLocked()} />,
    );
    expect(screen.getByText("Bộ sưu tập icon của tôi")).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(6);
  });

  it("desaturates a locked badge and leaves an unlocked one at full color", () => {
    const badges = allLocked();
    badges[0] = { slug: badges[0].slug, unlocked: true };
    const { container } = render(<ProfileBadgeRow heading="Icon collection" badges={badges} />);
    const images = container.querySelectorAll("img");
    expect(images[0].className).not.toMatch(/grayscale/);
    expect(images[1].className).toMatch(/grayscale/);
  });

  it("skips artwork for an unmapped slug but keeps the circle", () => {
    const { container } = render(
      <ProfileBadgeRow heading="Icon collection" badges={[{ slug: "unknown-slug", unlocked: false }]} />,
    );
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelectorAll(".rounded-full")).toHaveLength(1);
  });
});
