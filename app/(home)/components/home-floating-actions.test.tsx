import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomeFloatingActions } from "./home-floating-actions";
import type { RulesPanelContent } from "@/types/rules";
import type { FloatingActionButtonLabels } from "@/types/fab";
import { kudosMessages } from "@/utils/i18n";
import { mockRouter } from "@/vitest.setup";

// The Kudo modal reaches Supabase through Server Actions. Under Vitest those
// modules are loaded for real (Next replaces them with action references only
// at build time), so they are stubbed here — these tests are about the FAB and
// the rules panel, not about the network.
vi.mock("./kudo-modal/actions", () => ({
  searchKudoRecipients: vi.fn(async () => []),
  searchKudoMentions: vi.fn(async () => []),
  listKudoHashtags: vi.fn(async () => []),
  submitKudo: vi.fn(async () => ({ ok: true, kudoId: "test" })),
}));

const mockFabLabels: FloatingActionButtonLabels = {
  rules: "Thể lệ",
  writeKudos: "Viết KUDOS",
};

const mockRulesContent: RulesPanelContent = {
  title: "Thể lệ",
  receiver: {
    heading: "NGƯỜI NHẬN KUDOS: HUY HIỆU HERO",
    description: "Dựa trên số lượng đồng đội gửi trao Kudos",
    tiers: [
      {
        slug: "new-hero",
        name: "New Hero",
        condition: "Có 1-4 người",
        description: "Test",
      },
      {
        slug: "rising-hero",
        name: "Rising Hero",
        condition: "Có 5-9 người",
        description: "Test",
      },
      {
        slug: "super-hero",
        name: "Super Hero",
        condition: "Có 10–20 người",
        description: "Test",
      },
      {
        slug: "legend-hero",
        name: "Legend Hero",
        condition: "Có hơn 20 người",
        description: "Test",
      },
    ],
  },
  sender: {
    heading: "NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON",
    description: "Mỗi lời Kudos bạn gửi",
    badges: [
      { slug: "revival", name: "REVIVAL" },
      { slug: "touch-of-light", name: "TOUCH OF LIGHT" },
      { slug: "stay-gold", name: "STAY GOLD" },
      { slug: "flow-to-horizon", name: "FLOW TO HORIZON" },
      { slug: "beyond-the-boundary", name: "BEYOND THE BOUNDARY" },
      { slug: "root-further", name: "ROOT FURTHER" },
    ],
    note: "Những Sunner thu thập",
  },
  national: {
    heading: "KUDOS QUỐC DÂN",
    description: "5 Kudos nhận về",
  },
  close: "Đóng",
  writeKudos: "Viết KUDOS",
};

describe("HomeFloatingActions", () => {
  // Integration: Clicking "Thể lệ" on FAB opens the panel
  it("Should open the rules panel when Thể lệ button on FAB is clicked", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // Panel content should not be visible initially
    expect(
      screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).not.toBeInTheDocument();

    // Open FAB menu
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");
    await user.click(fabTrigger);

    // Now "Thể lệ" button should be visible in the menu
    const theLeButton = screen.getByText("Thể lệ") as HTMLButtonElement;
    expect(theLeButton).toBeInTheDocument();

    // Click "Thể lệ" to open the rules panel
    await user.click(theLeButton);

    // Rules panel content should now be visible
    expect(screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")).toBeInTheDocument();
  });

  // Panel is not mounted before opening
  it("Should not mount rules panel until Thể lệ button is clicked", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // Panel content should not be in DOM yet
    expect(
      screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).not.toBeInTheDocument();

    // Open FAB and click "Thể lệ"
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");
    await user.click(fabTrigger);

    const theLeButton = screen.getByText("Thể lệ") as HTMLButtonElement;
    await user.click(theLeButton);

    // Now it should be mounted
    expect(
      screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).toBeInTheDocument();
  });

  // Closing the panel should unmount it
  it("Should close and unmount the rules panel when Đóng button is clicked", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // Open FAB and click "Thể lệ"
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");
    await user.click(fabTrigger);

    const theLeButton = screen.getByText("Thể lệ") as HTMLButtonElement;
    await user.click(theLeButton);

    // Panel should be visible
    expect(
      screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).toBeInTheDocument();

    // Click Đóng button
    const closeButton = screen.getByText("Đóng");
    await user.click(closeButton);

    // Panel should be unmounted
    expect(
      screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).not.toBeInTheDocument();
  });

  // The Rules-panel "Viết KUDOS" now hands off to the Kudo modal: the panel
  // closes AND the modal opens. Only one dialog is mounted at a time, so two
  // `useModalDialog` instances never fight over focus restore.
  it("Should close the panel and open the Kudo modal when Viết KUDOS is clicked", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // Open FAB and click "Thể lệ"
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");
    await user.click(fabTrigger);

    const theLeButton = screen.getByText("Thể lệ") as HTMLButtonElement;
    await user.click(theLeButton);

    // Panel should be visible
    expect(
      screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).toBeInTheDocument();

    // Click Viết KUDOS button in the panel (find the gold button, not the FAB link)
    const allWriteKudosButtons = screen.getAllByText("Viết KUDOS");
    const writeKudosButton = allWriteKudosButtons.find(
      (btn) => (btn as HTMLElement).className.includes("bg-gold")
    ) as HTMLButtonElement;
    await user.click(writeKudosButton);

    // Panel should close
    expect(
      screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).not.toBeInTheDocument();

    // ...and the Kudo modal should have taken its place. Asserting the handoff,
    // not just the dismissal — the panel closing on its own would look
    // identical to the old dead-end behaviour this replaced.
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      screen.getByText(kudosMessages.vi.modalTitle)
    ).toBeInTheDocument();
  });

  // Test case ID-1: the homepage is PUBLIC, so the trigger is visible to
  // signed-out visitors — but writing a Kudo requires a session and the Server
  // Action refuses one. Sending them to /login is the honest failure; opening a
  // modal they could fill in and never submit is not.
  it("Should redirect a signed-out visitor to /login instead of opening the modal (ID-1)", async () => {
    const user = userEvent.setup();
    mockRouter.push.mockClear();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated={false}
      />
    );

    await user.click(screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS"));

    // The FAB's gold background comes from an inline style, not a `bg-gold`
    // class (that class belongs to the Rules panel's button), so select by role.
    // With the panel closed there is exactly one such button.
    await user.click(screen.getByRole("button", { name: "Viết KUDOS" }));

    expect(mockRouter.push).toHaveBeenCalledWith("/login");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Should open the modal directly from the FAB when authenticated", async () => {
    const user = userEvent.setup();
    mockRouter.push.mockClear();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    await user.click(screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS"));

    // The FAB's gold background comes from an inline style, not a `bg-gold`
    // class (that class belongs to the Rules panel's button), so select by role.
    // With the panel closed there is exactly one such button.
    await user.click(screen.getByRole("button", { name: "Viết KUDOS" }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  // Clicking FAB "Viết KUDOS" is separate from panel button
  it("Should have separate Viết KUDOS button on the FAB menu", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // Open FAB
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");
    await user.click(fabTrigger);

    // Both "Thể lệ" button and "Viết KUDOS" link should be visible
    const theLeButton = screen.getByText("Thể lệ");
    const writeKudosLink = screen.getByText("Viết KUDOS");

    expect(theLeButton).toBeInTheDocument();
    expect(writeKudosLink).toBeInTheDocument();
  });

  // FAB renders with default labels
  it("Should render FAB with provided labels", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // Open FAB to see the buttons with labels
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");
    await user.click(fabTrigger);

    expect(screen.getByText("Thể lệ")).toBeInTheDocument();
    expect(screen.getByText("Viết KUDOS")).toBeInTheDocument();
  });

  // Multiple opens and closes work correctly
  it("Should allow opening and closing the panel multiple times", async () => {
    const user = userEvent.setup();

    render(
      <HomeFloatingActions
        fabLabels={mockFabLabels}
        rulesContent={mockRulesContent}
        kudosMessages={kudosMessages.vi}
        isAuthenticated
      />
    );

    // First open/close cycle
    const fabTrigger = screen.getByLabelText("Mở nhanh Thể lệ / Viết KUDOS");

    // First cycle: open
    await user.click(fabTrigger);
    const theLeButton1 = screen.getByText("Thể lệ") as HTMLButtonElement;
    await user.click(theLeButton1);
    expect(
      screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).toBeInTheDocument();

    // First cycle: close
    const closeButton1 = screen.getByText("Đóng");
    await user.click(closeButton1);
    expect(
      screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).not.toBeInTheDocument();

    // Second cycle: open
    await user.click(fabTrigger);
    const theLeButton2 = screen.getByText("Thể lệ") as HTMLButtonElement;
    await user.click(theLeButton2);
    expect(
      screen.getByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).toBeInTheDocument();

    // Second cycle: close
    const closeButton2 = screen.getByText("Đóng");
    await user.click(closeButton2);
    expect(
      screen.queryByText("NGƯỜI NHẬN KUDOS: HUY HIỆU HERO")
    ).not.toBeInTheDocument();
  });
});
