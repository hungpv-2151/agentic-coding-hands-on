import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileStatsCard, type ProfileStatsLabels } from "./profile-stats-card";
import type { ProfileStats } from "@/types/profile";

const LABELS: ProfileStatsLabels = {
  kudosReceived: "Số Kudos bạn nhận được:",
  kudosSent: "Số Kudos bạn đã gửi:",
  heartsReceived: "Số tim bạn nhận được:",
  secretBoxesOpened: "Số Secret Box bạn đã mở:",
  secretBoxesUnopened: "Số Secret Box chưa mở:",
  openSecretBox: "Mở Secret Box",
};

const STATS: ProfileStats = {
  kudosReceived: 5,
  kudosSent: 25,
  heartsReceived: 12,
  secretBoxesOpened: 0,
  secretBoxesUnopened: 0,
};

function renderCard(overrides: Partial<Parameters<typeof ProfileStatsCard>[0]> = {}) {
  return render(
    <ProfileStatsCard
      stats={STATS}
      labels={LABELS}
      onOpenSecretBox={vi.fn()}
      secretBoxEnabled={false}
      {...overrides}
    />,
  );
}

describe("ProfileStatsCard", () => {
  it("renders all five stat rows", () => {
    renderCard();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getAllByText("0")).toHaveLength(2);
  });

  it("disables the Mở Secret Box button when secretBoxEnabled is false, without hiding it", () => {
    renderCard({ secretBoxEnabled: false });
    const button = screen.getByRole("button", { name: /Mở Secret Box/i });
    expect(button).toBeVisible();
    expect(button).toBeDisabled();
  });

  it("enables the button and calls onOpenSecretBox when secretBoxEnabled is true", async () => {
    const onOpenSecretBox = vi.fn();
    renderCard({ secretBoxEnabled: true, onOpenSecretBox });
    const button = screen.getByRole("button", { name: /Mở Secret Box/i });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onOpenSecretBox).toHaveBeenCalledOnce();
  });
});
