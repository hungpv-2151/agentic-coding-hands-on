import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KudosMessages, ProfileMessages } from "@/types/i18n";
import type { BoardFeedPage, BoardKudo } from "@/types/kudos-board";
import type { ProfileView } from "@/types/profile";
import { profileMessages, kudosBoardMessages } from "@/utils/i18n";
import { profileBadgeSlots } from "@/utils/profile/profile-badges";

/**
 * The route's TWO FACES, asserted at the seam where they diverge.
 *
 * Every requirement here is a decision recorded in
 * `plans/260731-1423-profile-page/clarifications.md`, and each one is invisible to
 * the type checker:
 *   * the stats card is REPLACED by a write bar, not hidden beside it;
 *   * "Đã gửi" does not exist on someone else's profile — because its count would
 *     publish how many Kudos they sent anonymously;
 *   * the badge heading loses its first-person possessive;
 *   * the write bar hands the viewed Sunner to the compose modal already chosen.
 *
 * `stats === null` is the ONE input that drives all four. So the fixture varies only
 * that, and the tests read as "what changes when you are not looking at yourself".
 */

const SELF = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const loadProfileFeedPage = vi.fn<
  (profileId: string, direction: string, cursor: string | null) => Promise<BoardFeedPage>
>();
const toggleHeart = vi.fn();

vi.mock("./actions", () => ({
  loadProfileFeedPage: (...args: [string, string, string | null]) =>
    loadProfileFeedPage(...args),
}));

vi.mock("@/app/kudos/actions", () => ({
  toggleHeart: (...args: unknown[]) => toggleHeart(...args),
  loadMoreBoardFeed: vi.fn(),
}));

/**
 * The compose modal, replaced by a probe.
 *
 * The real container fetches its hashtag catalog on mount and drags the whole editor
 * in. What this file needs to know is one thing — WHO it was handed as the recipient —
 * so the probe prints exactly that. `kudo-modal.test.tsx` covers the real component.
 */
vi.mock("@/app/(home)/components/kudo-modal/kudo-modal-container", () => ({
  KudoModalContainer: ({
    presetRecipient,
  }: {
    presetRecipient?: { id: string; fullName: string } | null;
  }) => (
    <div data-testid="compose-modal">
      <span data-testid="preset-recipient-id">{presetRecipient?.id ?? "none"}</span>
      <span data-testid="preset-recipient-name">{presetRecipient?.fullName ?? "none"}</span>
    </div>
  ),
}));

const { ProfileScreen } = await import("./profile-screen");

const t: ProfileMessages = profileMessages.vi;
const card = kudosBoardMessages.vi.card;

function kudo(overrides: Partial<BoardKudo> = {}): BoardKudo {
  return {
    id: "kudo-1",
    sender: {
      id: OTHER,
      fullName: "Người gửi",
      avatarUrl: null,
      department: null,
      heroTier: null,
      hoaThi: 0,
    },
    anonymousName: null,
    recipient: {
      id: SELF,
      fullName: "Tôi",
      avatarUrl: null,
      department: null,
      heroTier: null,
      hoaThi: 0,
    },
    title: "IDOL GIỚI TRẺ",
    bodyHtml: "<p>Cảm ơn bạn</p>",
    createdAt: "2026-07-31T10:00:00.000Z",
    hashtagLabels: [],
    imageUrls: [],
    heartCount: 0,
    heartedByMe: false,
    canHeart: true,
    ...overrides,
  };
}

/** `stats !== null` is the self view; `stats === null` is anybody else's. */
function view(overrides: Partial<ProfileView> = {}): ProfileView {
  return {
    header: {
      profileId: SELF,
      fullName: "Nguyễn Văn A",
      department: "CTO",
      avatarUrl: null,
      heroTier: "rising-hero",
      hoaThi: 1,
    },
    stats: {
      kudosReceived: 12,
      kudosSent: 25,
      heartsReceived: 40,
      secretBoxesOpened: 0,
      secretBoxesUnopened: 0,
    },
    badges: profileBadgeSlots(),
    counts: { received: 12, sent: 25 },
    ...overrides,
  };
}

/** The other-Sunner shape: no stats, and therefore no sent count. */
function otherView(): ProfileView {
  return view({
    header: { ...view().header, profileId: OTHER, fullName: "Trần Thị B" },
    stats: null,
    counts: { received: 7, sent: null },
  });
}

/**
 * The value rendered beside a stat label.
 *
 * Scoped to its own row rather than searching the page for the text: several "0"s
 * appear on this screen (two Secret Box rows AND a card's heart count), so a bare
 * `getAllByText("0")` asserts a page-wide coincidence instead of a row's value.
 */
function statValueFor(label: string): string | null {
  const row = screen.getByText(label).parentElement;
  return row?.querySelector("span:last-child")?.textContent ?? null;
}

/**
 * The six collectible badge circles.
 *
 * `alt=""` keeps them out of the `img` role, so this matches on src — and matches
 * `/badge-` with the leading slash on purpose, because `HeroBadge`'s tier artwork is
 * `hero-badge-*.png` and a looser `badge-` would count it as a seventh badge.
 */
function badgeImages(container: HTMLElement): Element[] {
  return Array.from(container.querySelectorAll('img[src*="/badge-"]'));
}

/** The heart control carries no aria-label — `aria-pressed` is what identifies it. */
function heartButton(container: HTMLElement): HTMLElement {
  const button = container.querySelector("button[aria-pressed]");
  if (!button) throw new Error("no heart button rendered");
  return button as HTMLElement;
}

/**
 * Pick an option from the direction dropdown.
 *
 * Scoped to the open listbox, because the trigger shows the ACTIVE direction — so
 * re-picking the current option would otherwise match the trigger and the option
 * alike. The clickable element is the BUTTON inside `<li role="option">`, not the li:
 * a click on the li never reaches the child's handler.
 */
async function chooseDirection(optionLabel: string) {
  await userEvent.click(screen.getByRole("button", { name: /Đã (nhận|gửi)/ }));
  const list = screen.getByRole("listbox");
  await userEvent.click(within(list).getByRole("button", { name: optionLabel }));
}

function renderScreen(v: ProfileView, feed: BoardKudo[] = [kudo()]) {
  return render(
    <ProfileScreen
      t={t}
      card={card}
      view={v}
      initialFeed={feed}
      initialCursor={null}
      kudosModalMessages={{} as KudosMessages}
    />,
  );
}

beforeEach(() => {
  loadProfileFeedPage.mockReset();
  toggleHeart.mockReset();
});

describe("ProfileScreen — your own profile", () => {
  it("renders the stats card, not a write bar", () => {
    renderScreen(view());

    expect(screen.getByText(t.stats.kudosReceived)).toBeInTheDocument();
    expect(screen.queryByText(/Gửi lời cảm ơn/)).not.toBeInTheDocument();
  });

  it("shows the caller's real counters, each beside its own label", () => {
    renderScreen(view());

    expect(statValueFor(t.stats.kudosReceived)).toBe("12");
    expect(statValueFor(t.stats.kudosSent)).toBe("25");
    expect(statValueFor(t.stats.heartsReceived)).toBe("40");
  });

  it("uses the first-person badge heading", () => {
    renderScreen(view());

    expect(screen.getByText(t.badges.headingOwn)).toBeInTheDocument();
    expect(screen.queryByText(t.badges.headingOther)).not.toBeInTheDocument();
  });

  it("offers BOTH directions, with their counts interpolated", async () => {
    renderScreen(view());

    await userEvent.click(screen.getByRole("button", { name: /Đã nhận/ }));

    expect(screen.getByRole("option", { name: "Đã nhận (12)" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Đã gửi (25)" })).toBeInTheDocument();
  });

  it("keeps the Secret Box button disabled — the prize system is deferred", () => {
    renderScreen(view());

    expect(screen.getByRole("button", { name: /Mở Secret Box/ })).toBeDisabled();
  });

  it("shows 0 / 0 for the two Secret Box rows rather than hiding them", () => {
    // The honest version of "not built yet": the design's rows are rendered with real
    // zeroes and a disabled button, rather than invented numbers or missing rows.
    renderScreen(view());

    expect(statValueFor(t.stats.secretBoxesOpened)).toBe("0");
    expect(statValueFor(t.stats.secretBoxesUnopened)).toBe("0");
  });
});

describe("ProfileScreen — another Sunner's profile", () => {
  it("replaces the whole stats card with the write bar", () => {
    renderScreen(otherView());

    // Not merely hidden: every label on that card is second-person, so it would be
    // meaningless above another person's name.
    expect(screen.queryByText(t.stats.kudosReceived)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mở Secret Box/ })).not.toBeInTheDocument();
    expect(screen.getByText("Gửi lời cảm ơn và ghi nhận đến Trần Thị B")).toBeInTheDocument();
  });

  it("offers Received ONLY — no Sent option at all", async () => {
    renderScreen(otherView());

    await userEvent.click(screen.getByRole("button", { name: /Đã nhận/ }));

    expect(screen.getByRole("option", { name: "Đã nhận (7)" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Đã gửi/ })).not.toBeInTheDocument();
  });

  it("never prints a sent count anywhere on the page", () => {
    // The leak this closes: `profile_kudos_stats.kudos_sent` counts the Kudos they sent
    // ANONYMOUSLY, which no feed will ever show. Any Sent surface here either publishes
    // that number or contradicts itself.
    renderScreen(otherView());

    expect(screen.queryByText(/Đã gửi/)).not.toBeInTheDocument();
  });

  it("drops the possessive from the badge heading", () => {
    renderScreen(otherView());

    expect(screen.getByText(t.badges.headingOther)).toBeInTheDocument();
    expect(screen.queryByText(t.badges.headingOwn)).not.toBeInTheDocument();
  });
});

describe("ProfileScreen — the badge row", () => {
  it("renders all six slots", () => {
    const { container } = renderScreen(view());

    // Locked badges render their REAL artwork, desaturated — six images, not six empty
    // placeholders. That was the decision: grey the assets, do not hide the slots.
    expect(badgeImages(container)).toHaveLength(6);
  });

  it("greys every slot, since nothing unlocks a badge yet", () => {
    const { container } = renderScreen(view());

    expect(view().badges.every((slot) => !slot.unlocked)).toBe(true);
    for (const img of badgeImages(container)) {
      expect(img.className).toContain("grayscale");
    }
  });
});

describe("ProfileScreen — the write bar and the compose modal", () => {
  it("opens no modal until the bar is clicked", () => {
    renderScreen(otherView());

    expect(screen.queryByTestId("compose-modal")).not.toBeInTheDocument();
  });

  it("hands the viewed Sunner to the modal already chosen as recipient", async () => {
    renderScreen(otherView());

    await userEvent.click(screen.getByRole("button", { name: /Gửi lời cảm ơn/ }));

    expect(screen.getByTestId("compose-modal")).toBeInTheDocument();
    expect(screen.getByTestId("preset-recipient-id")).toHaveTextContent(OTHER);
    expect(screen.getByTestId("preset-recipient-name")).toHaveTextContent("Trần Thị B");
  });

  it("offers no write bar on your own profile — you cannot thank yourself", () => {
    // The database refuses it too (`kudos_no_self`), but the surface should not invite
    // the attempt in the first place.
    renderScreen(view());

    expect(screen.queryByRole("button", { name: /Gửi lời cảm ơn/ })).not.toBeInTheDocument();
  });
});

describe("ProfileScreen — switching direction", () => {
  it("fetches page 1 of the newly chosen direction", async () => {
    loadProfileFeedPage.mockResolvedValue({ items: [], nextCursor: null });
    renderScreen(view());

    await chooseDirection("Đã gửi (25)");

    // Cursor `null` — page 1, not a continuation of the other list.
    await waitFor(() =>
      expect(loadProfileFeedPage).toHaveBeenCalledWith(SELF, "sent", null),
    );
  });

  it("moves the trigger label only once the new page has landed", async () => {
    loadProfileFeedPage.mockResolvedValue({ items: [], nextCursor: null });
    renderScreen(view());

    await chooseDirection("Đã gửi (25)");

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Đã gửi (25)" })).toBeInTheDocument(),
    );
  });

  it("shows the SENT empty copy once the sent list comes back empty", async () => {
    loadProfileFeedPage.mockResolvedValue({ items: [], nextCursor: null });
    renderScreen(view());

    await chooseDirection("Đã gửi (25)");

    // Not the received wording: "no Kudos yet" and "you have not sent any" are
    // different facts.
    await waitFor(() => expect(screen.getByText(t.feed.emptySent)).toBeInTheDocument());
    expect(screen.queryByText(t.feed.emptyReceived)).not.toBeInTheDocument();
  });

  it("discards the other direction's cards instead of stacking them", async () => {
    loadProfileFeedPage.mockResolvedValue({ items: [], nextCursor: null });
    renderScreen(view());

    await chooseDirection("Đã gửi (25)");

    // `BoardFeedLoader` is keyed on the direction, so React throws away the pages
    // appended by infinite scroll — they belong to the list you just left.
    await waitFor(() =>
      expect(screen.queryByText("IDOL GIỚI TRẺ")).not.toBeInTheDocument(),
    );
  });

  it("keeps the current list and label when the switch fails", async () => {
    loadProfileFeedPage.mockRejectedValue(new Error("network"));
    renderScreen(view());

    await chooseDirection("Đã gửi (25)");

    // A reader looking at a stale-but-true list beats one told they have sent nothing.
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Đã nhận (12)" })).toBeInTheDocument(),
    );
    expect(screen.getByText("IDOL GIỚI TRẺ")).toBeInTheDocument();
  });

  it("re-picking the active direction is a no-op, not a clear", async () => {
    renderScreen(view());

    await chooseDirection("Đã nhận (12)");

    // `BoardFilterDropdown` reports `null` for "the active option was clicked again".
    // There is no unfiltered state to fall back to here, so nothing should be fetched
    // and the list must not blank.
    expect(loadProfileFeedPage).not.toHaveBeenCalled();
    expect(screen.getByText("IDOL GIỚI TRẺ")).toBeInTheDocument();
  });
});

describe("ProfileScreen — the feed", () => {
  it("shows the received empty copy when the list is empty", () => {
    renderScreen(view(), []);

    expect(screen.getByText(t.feed.emptyReceived)).toBeInTheDocument();
  });

  it("heads the KUDOS section once, not twice", () => {
    // `ProfileKudosHeader` is the section's header; `AllKudosSection` renders its own
    // only when given one. Two would mean an empty <h2> and a stray divider.
    renderScreen(view());

    expect(screen.getAllByText(t.kudosTitle)).toHaveLength(1);
  });

  it("routes a heart through the board's existing server action, untouched", async () => {
    toggleHeart.mockResolvedValue({ ok: true, hearted: true, heartCount: 1 });
    const { container } = renderScreen(view());

    await userEvent.click(heartButton(container));

    // The same action the board calls — which already refuses self-hearts and
    // signed-out callers, so this page adds no second opinion about either.
    expect(toggleHeart).toHaveBeenCalledWith("kudo-1");
  });

  it("adopts the server's heart count rather than incrementing locally", async () => {
    toggleHeart.mockResolvedValue({ ok: true, hearted: true, heartCount: 9 });
    const { container } = renderScreen(view());

    await userEvent.click(heartButton(container));

    await waitFor(() => expect(heartButton(container)).toHaveTextContent("9"));
  });

  it("marks the card hearted from the server's answer", async () => {
    toggleHeart.mockResolvedValue({ ok: true, hearted: true, heartCount: 1 });
    const { container } = renderScreen(view());

    await userEvent.click(heartButton(container));

    await waitFor(() =>
      expect(heartButton(container)).toHaveAttribute("aria-pressed", "true"),
    );
  });

  it("surfaces the board's own refusal copy for a self-heart", async () => {
    toggleHeart.mockResolvedValue({ ok: false, reason: "own-kudo" });
    const { container } = renderScreen(view());

    await userEvent.click(heartButton(container));

    await waitFor(() => expect(screen.getByText(card.ownKudosToast)).toBeInTheDocument());
  });
});
