import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { KudosMessages } from "@/types/i18n";
import type { KudoRecipient } from "@/types/kudos";
import { kudosMessages } from "@/utils/i18n";

/**
 * `KudoModalContainer`'s recipient seeding — the one part of this shared component the
 * profile page changed.
 *
 * This file exists because the container has THREE call sites (the homepage floating
 * action, the `/kudos` board, and now the profile write bar) and the change touched
 * state that all three depend on: the initial recipient, and the effect that searches
 * as you type. `kudo-modal.test.tsx` exercises the presentational `KudoModal`, which
 * never sees either. So the regression surface here was genuinely unasserted.
 *
 * Two behaviours are pinned:
 *   1. with no `presetRecipient`, the container starts exactly as it did before —
 *      empty box, and typing still searches;
 *   2. with one, the recipient is pre-selected AND no search fires for a name the
 *      sender never typed (which would pop a suggestion list over an untouched field).
 */

const searchKudoRecipients = vi.fn<(term: string) => Promise<KudoRecipient[]>>(async () => []);

vi.mock("./actions", () => ({
  listKudoHashtags: async () => [],
  searchKudoMentions: async () => [],
  searchKudoRecipients: (term: string) => searchKudoRecipients(term),
  submitKudo: async () => ({ ok: true, kudoId: "kudo-1" }),
}));

// The rich-text editor pulls TipTap and a ProseMirror view into jsdom, which is a lot
// of machinery for a test about one input. The recipient field is untouched by it.
vi.mock("@/components/rich-text-editor/use-kudo-editor", () => ({
  useKudoEditor: () => ({ editor: null, isEmpty: true, runCommand: vi.fn(), isActive: () => false }),
}));
vi.mock("@/components/rich-text-editor/kudo-editor-content", () => ({
  KudoEditorContent: () => <div data-testid="editor" />,
}));

const { KudoModalContainer } = await import("./kudo-modal-container");

const t: KudosMessages = kudosMessages.vi;

const BOB: KudoRecipient = {
  id: "22222222-2222-4222-8222-222222222222",
  fullName: "Trần Văn Bob",
  avatarUrl: null,
  department: "SPD",
};

function recipientInput(): HTMLInputElement {
  return screen.getByPlaceholderText(t.recipient.placeholder) as HTMLInputElement;
}

beforeEach(() => {
  searchKudoRecipients.mockClear();
  searchKudoRecipients.mockResolvedValue([]);
});

describe("KudoModalContainer — without a preset recipient (the shipped behaviour)", () => {
  it("opens with an empty recipient box", () => {
    render(<KudoModalContainer t={t} onClose={vi.fn()} />);

    expect(recipientInput().value).toBe("");
  });

  it("issues no search on mount", () => {
    render(<KudoModalContainer t={t} onClose={vi.fn()} />);

    expect(searchKudoRecipients).not.toHaveBeenCalled();
  });

  it("still searches once the sender types — the guard must not break lookup", async () => {
    render(<KudoModalContainer t={t} onClose={vi.fn()} />);

    await userEvent.type(recipientInput(), "Bob");

    await waitFor(() => expect(searchKudoRecipients).toHaveBeenCalled());
    expect(searchKudoRecipients).toHaveBeenLastCalledWith("Bob");
  });
});

describe("KudoModalContainer — with a preset recipient (the profile write bar)", () => {
  it("opens with that Sunner already in the recipient box", () => {
    render(<KudoModalContainer t={t} onClose={vi.fn()} presetRecipient={BOB} />);

    expect(recipientInput().value).toBe("Trần Văn Bob");
  });

  it("issues NO search for the pre-filled name", async () => {
    // The point of the guard: a search here would resolve into a suggestion list
    // dropped over a field the sender never touched.
    render(<KudoModalContainer t={t} onClose={vi.fn()} presetRecipient={BOB} />);

    // Long enough for the 250ms debounce to have fired if it were going to.
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(searchKudoRecipients).not.toHaveBeenCalled();
  });

  it("shows no suggestion list over the untouched field", async () => {
    render(<KudoModalContainer t={t} onClose={vi.fn()} presetRecipient={BOB} />);
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });

  it("leaves the field editable — a preset is a guess, not a lock", async () => {
    render(<KudoModalContainer t={t} onClose={vi.fn()} presetRecipient={BOB} />);

    await userEvent.clear(recipientInput());
    await userEvent.type(recipientInput(), "Alice");

    expect(recipientInput().value).toBe("Alice");
    // Editing moves the query away from the selected name, so search resumes.
    await waitFor(() => expect(searchKudoRecipients).toHaveBeenLastCalledWith("Alice"));
  });

  it("treats an explicit null preset as no preset at all", () => {
    // Every existing call site passes nothing; `null` is the documented default and
    // must behave identically.
    render(<KudoModalContainer t={t} onClose={vi.fn()} presetRecipient={null} />);

    expect(recipientInput().value).toBe("");
    expect(searchKudoRecipients).not.toHaveBeenCalled();
  });
});
