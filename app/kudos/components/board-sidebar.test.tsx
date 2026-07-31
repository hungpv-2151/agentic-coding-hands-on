import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BoardSidebar, type BoardSidebarLabels } from "./board-sidebar";
import type { BoardStats } from "@/types/kudos-board";

const LABELS: BoardSidebarLabels = {
  kudosReceived: "Số Kudos bạn nhận được:",
  kudosSent: "Số Kudos bạn đã gửi:",
  heartsReceived: "Số tim bạn nhận được:",
  secretBoxesOpened: "Số Secret Box bạn đã mở:",
  secretBoxesUnopened: "Số Secret Box chưa mở:",
  openSecretBox: "Mở Secret Box",
  leaderboardTitle: "10 SUNNER NHẬN QUÀ MỚI NHẤT",
  leaderboardEmpty: "Chưa có dữ liệu",
};

const STATS: BoardStats = {
  kudosReceived: 25,
  kudosSent: 12,
  heartsReceived: 8,
  secretBoxesOpened: 0,
  secretBoxesUnopened: 0,
};

function renderSidebar(overrides: Partial<Parameters<typeof BoardSidebar>[0]> = {}) {
  return render(
    <BoardSidebar
      stats={STATS}
      recentPrizes={[]}
      onOpenSecretBox={vi.fn()}
      secretBoxEnabled={false}
      onPersonClick={vi.fn()}
      labels={LABELS}
      {...overrides}
    />,
  );
}

describe("BoardSidebar", () => {
  it("renders the three real stats plus the two Secret Box rows as 0", () => {
    renderSidebar();
    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getAllByText("0")).toHaveLength(2);
  });

  it("renders every row as the em dash when stats is null (signed-out visitor)", () => {
    renderSidebar({ stats: null });
    expect(screen.getAllByText("—")).toHaveLength(5);
    expect(screen.queryByText("25")).not.toBeInTheDocument();
  });

  it("disables the Mở Secret Box button when secretBoxEnabled is false, without hiding it", () => {
    renderSidebar({ secretBoxEnabled: false });
    const button = screen.getByRole("button", { name: /Mở Secret Box/i });
    expect(button).toBeVisible();
    expect(button).toBeDisabled();
  });

  it("enables the Mở Secret Box button and calls onOpenSecretBox when secretBoxEnabled is true", async () => {
    const onOpenSecretBox = vi.fn();
    renderSidebar({ secretBoxEnabled: true, onOpenSecretBox });
    const button = screen.getByRole("button", { name: /Mở Secret Box/i });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onOpenSecretBox).toHaveBeenCalledOnce();
  });

  it("renders the leaderboard's empty state when recentPrizes is []", () => {
    renderSidebar({ recentPrizes: [] });
    expect(screen.getByText("Chưa có dữ liệu")).toBeInTheDocument();
  });

  it("renders leaderboard rows and forwards onPersonClick", async () => {
    const onPersonClick = vi.fn();
    renderSidebar({
      onPersonClick,
      recentPrizes: [
        {
          profileId: "p1",
          fullName: "Huỳnh Dương Xuân",
          avatarUrl: null,
          prizeLabel: "Nhận được 1 áo phông SAA",
        },
      ],
    });
    await userEvent.click(screen.getByText("Huỳnh Dương Xuân"));
    expect(onPersonClick).toHaveBeenCalledWith("p1");
  });
});
