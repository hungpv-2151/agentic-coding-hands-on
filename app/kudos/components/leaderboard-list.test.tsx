import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeaderboardList } from "./leaderboard-list";
import type { PrizeRecipient } from "@/types/kudos-board";

const RECIPIENTS: PrizeRecipient[] = [
  {
    profileId: "p1",
    fullName: "Huỳnh Dương Xuân",
    avatarUrl: "https://example.com/avatar.png",
    prizeLabel: "Nhận được 1 áo phông SAA",
  },
  {
    profileId: "p2",
    fullName: "Nguyễn Văn A",
    avatarUrl: null,
    prizeLabel: "Nhận được 1 voucher",
  },
];

describe("LeaderboardList", () => {
  it("shows the documented empty state when there are no recipients (TC d662780b)", () => {
    render(
      <LeaderboardList
        title="10 SUNNER NHẬN QUÀ MỚI NHẤT"
        emptyLabel="Chưa có dữ liệu"
        recipients={[]}
        onPersonClick={vi.fn()}
      />,
    );
    expect(screen.getByText("Chưa có dữ liệu")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("renders one row per recipient with name and prize label", () => {
    render(
      <LeaderboardList
        title="10 SUNNER NHẬN QUÀ MỚI NHẤT"
        emptyLabel="Chưa có dữ liệu"
        recipients={RECIPIENTS}
        onPersonClick={vi.fn()}
      />,
    );
    expect(screen.getByText("Huỳnh Dương Xuân")).toBeInTheDocument();
    expect(screen.getByText("Nhận được 1 áo phông SAA")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.queryByText("Chưa có dữ liệu")).not.toBeInTheDocument();
  });

  it("calls onPersonClick with the profileId when a row is clicked (TC 6b1e2359)", async () => {
    const onPersonClick = vi.fn();
    render(
      <LeaderboardList
        title="title"
        emptyLabel="empty"
        recipients={RECIPIENTS}
        onPersonClick={onPersonClick}
      />,
    );
    await userEvent.click(screen.getByText("Huỳnh Dương Xuân"));
    expect(onPersonClick).toHaveBeenCalledWith("p1");
  });

  it("calls onPersonHover when a row is hovered", async () => {
    const onPersonHover = vi.fn();
    render(
      <LeaderboardList
        title="title"
        emptyLabel="empty"
        recipients={RECIPIENTS}
        onPersonClick={vi.fn()}
        onPersonHover={onPersonHover}
      />,
    );
    await userEvent.hover(screen.getByText("Huỳnh Dương Xuân"));
    expect(onPersonHover).toHaveBeenCalledWith("p1");
  });

  it("falls back to a placeholder avatar when avatarUrl is null", () => {
    const { container } = render(
      <LeaderboardList
        title="title"
        emptyLabel="empty"
        recipients={RECIPIENTS}
        onPersonClick={vi.fn()}
      />,
    );
    const sources = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    expect(sources).toContain("https://example.com/avatar.png");
    expect(sources.some((src) => src?.includes("avatar-placeholder.png"))).toBe(true);
  });
});
