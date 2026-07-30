import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KudoModal, KUDO_MODAL_DEFAULT_IMAGES } from "./kudo-modal";
import type { KudoRecipientOption, KudoHashtagOption, KudoImageItem } from "./kudo-modal-types";

// Helper to render KudoModal with minimal required props
function renderKudoModal(
  overrides: Partial<Parameters<typeof KudoModal>[0]> = {},
) {
  const defaultProps = {
    onCancel: vi.fn(),
    onSubmit: vi.fn(),
    submitting: false,
    recipientOptions: [],
    recipientQuery: "",
    onRecipientQueryChange: vi.fn(),
    selectedRecipient: null,
    onSelectRecipient: vi.fn(),
    titleValue: "",
    onTitleChange: vi.fn(),
    hashtagCatalog: [],
    selectedHashtags: [],
    onAddHashtag: vi.fn(),
    onRemoveHashtag: vi.fn(),
    onCreateHashtag: vi.fn(),
    images: [],
    onAddImage: vi.fn(),
    onRemoveImage: vi.fn(),
    isAnonymous: false,
    onAnonymousChange: vi.fn(),
    anonymousName: "",
    onAnonymousNameChange: vi.fn(),
  };

  return render(<KudoModal {...defaultProps} {...overrides} />);
}

describe("KudoModal — structure", () => {
  it("should render the modal title", () => {
    renderKudoModal();
    expect(screen.getByText("Gửi lời cám ơn và ghi nhận đến đồng đội")).toBeInTheDocument();
  });

  it("should render the recipient label", () => {
    renderKudoModal();
    expect(screen.getByText("Người nhận")).toBeInTheDocument();
  });

  it("should render the title field label (Danh hiệu)", () => {
    renderKudoModal();
    expect(screen.getByText("Danh hiệu")).toBeInTheDocument();
  });

  it("should render the title field hints", () => {
    renderKudoModal();
    // The hints are in a paragraph with a <br>, so search for each separately
    expect(screen.getByText(/Ví dụ: Người truyền động lực cho tôi\./)).toBeInTheDocument();
    expect(screen.getByText(/Danh hiệu sẽ hiển thị làm tiêu đề Kudos/)).toBeInTheDocument();
  });

  it("should render the hashtag label", () => {
    renderKudoModal();
    expect(screen.getByText("Hashtag")).toBeInTheDocument();
  });

  it("should render the image label", () => {
    renderKudoModal();
    expect(screen.getByText("Image")).toBeInTheDocument();
  });

  it("should render the mention hint", () => {
    renderKudoModal();
    // The hint text might have special characters, so search for a part of it
    expect(screen.getByText(/Bạn có thể.*để nhắc tới đồng nghiệp/)).toBeInTheDocument();
  });

  it("should render cancel and submit buttons", () => {
    renderKudoModal();
    expect(screen.getByText("Hủy")).toBeInTheDocument();
    expect(screen.getByText("Gửi")).toBeInTheDocument();
  });

  it("should render the community guidelines link", () => {
    renderKudoModal({ communityGuidelinesHref: "https://guidelines.com" });
    const link = screen.getByText("Tiêu chuẩn cộng đồng");
    expect(link).toHaveAttribute("href", "https://guidelines.com");
  });
});

describe("KudoModal — recipient field", () => {
  it("should render the recipient field", () => {
    renderKudoModal();
    expect(screen.getByText("Người nhận")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Tìm kiếm")).toBeInTheDocument();
  });

  it("should call onRecipientQueryChange when typing", async () => {
    const onRecipientQueryChange = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({
      onRecipientQueryChange,
      recipientOptions: [],
    });

    const input = screen.getByPlaceholderText("Tìm kiếm") as HTMLInputElement;
    await user.type(input, "alice");

    expect(onRecipientQueryChange).toHaveBeenCalled();
  });

  it("should accept recipient options and selected recipient as props", () => {
    const selected: KudoRecipientOption = { id: "1", name: "Alice" };
    const options: KudoRecipientOption[] = [
      { id: "1", name: "Alice" },
      { id: "2", name: "Bob" },
    ];

    // Just verify that the props are accepted and the field renders without error
    renderKudoModal({ selectedRecipient: selected, recipientOptions: options });
    expect(screen.getByText("Người nhận")).toBeInTheDocument();
  });
});

describe("KudoModal — title field", () => {
  it("should call onTitleChange when title is edited", async () => {
    const onTitleChange = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({ onTitleChange });

    const placeholder = "Dành tặng một danh hiệu cho đồng đội";
    const input = screen.getByPlaceholderText(placeholder) as HTMLInputElement;

    await user.type(input, "Best Leader");

    expect(onTitleChange).toHaveBeenCalled();
  });

  it("should accept title value as prop", () => {
    renderKudoModal({ titleValue: "Best Leader" });

    // Just verify the field renders with the value prop accepted
    const titleField = screen.getByPlaceholderText("Dành tặng một danh hiệu cho đồng đội") as HTMLInputElement;
    expect(titleField).toBeInTheDocument();
  });

  it("should display title error when provided", () => {
    renderKudoModal({
      errors: { title: "Title is too long" },
    });

    expect(screen.getByText("Title is too long")).toBeInTheDocument();
  });
});

describe("KudoModal — hashtag field", () => {
  it("should display selected hashtags as chips", () => {
    const selectedHashtags: KudoHashtagOption[] = [
      { id: "1", label: "Leadership" },
      { id: "2", label: "Teamwork" },
    ];

    renderKudoModal({ selectedHashtags });

    // Hashtags are displayed with # prefix in chips
    expect(screen.getByText("#Leadership")).toBeInTheDocument();
    expect(screen.getByText("#Teamwork")).toBeInTheDocument();
  });

  it("should accept hashtag catalog as prop", () => {
    const catalog: KudoHashtagOption[] = [
      { id: "1", label: "Innovation" },
      { id: "2", label: "Collaboration" },
    ];

    // Just verify the modal renders without error when catalog is provided
    renderKudoModal({ hashtagCatalog: catalog });

    // The catalog options only render in the dropdown when it's opened
    expect(screen.getByText("Hashtag")).toBeInTheDocument();
  });

  it("should call onRemoveHashtag when remove button is clicked", async () => {
    const onRemoveHashtag = vi.fn();
    const user = userEvent.setup();

    const selectedHashtags: KudoHashtagOption[] = [
      { id: "1", label: "Leadership" },
    ];

    renderKudoModal({
      selectedHashtags,
      onRemoveHashtag,
    });

    // Find the remove button for the hashtag using the pattern it creates
    const removeButton = screen.getByLabelText(/Xóa hashtag.*Leadership/);
    await user.click(removeButton);

    expect(onRemoveHashtag).toHaveBeenCalledWith("1");
  });

  it("should hide add hashtag button when at 5 hashtags (ID-16, ID-17)", async () => {
    const selectedHashtags: KudoHashtagOption[] = Array.from({ length: 5 }, (_, i) => ({
      id: `${i}`,
      label: `Tag${i}`,
    }));

    const { rerender } = renderKudoModal({ selectedHashtags });

    // At 5 tags, the add button should be hidden
    // Look for buttons that contain both the label text AND "Tối đa 5" (the max count suffix)
    const allButtons = screen.queryAllByRole("button");
    const addButton = allButtons.find((btn) =>
      btn.textContent?.includes("Hashtag") && btn.textContent?.includes("Tối đa 5")
    );
    expect(addButton).toBeUndefined();

    // Remove one tag
    const removeButtons = screen.getAllByLabelText(/Xóa hashtag/);
    expect(removeButtons.length).toBeGreaterThanOrEqual(1);

    const updatedTags = selectedHashtags.slice(0, 4);

    rerender(
      <KudoModal
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
        recipientOptions={[]}
        recipientQuery=""
        onRecipientQueryChange={vi.fn()}
        selectedRecipient={null}
        onSelectRecipient={vi.fn()}
        titleValue=""
        onTitleChange={vi.fn()}
        hashtagCatalog={[]}
        selectedHashtags={updatedTags}
        onAddHashtag={vi.fn()}
        onRemoveHashtag={vi.fn()}
        onCreateHashtag={vi.fn()}
        images={[]}
        onAddImage={vi.fn()}
        onRemoveImage={vi.fn()}
        isAnonymous={false}
        onAnonymousChange={vi.fn()}
        anonymousName=""
        onAnonymousNameChange={vi.fn()}
      />
    );

    // Now with 4 tags, add button should be visible
    const updatedAllButtons = screen.queryAllByRole("button");
    const updatedAddButton = updatedAllButtons.find((btn) =>
      btn.textContent?.includes("Hashtag") && btn.textContent?.includes("Tối đa 5")
    );
    expect(updatedAddButton).toBeDefined();
  });

  it("should display hashtag error when provided", () => {
    renderKudoModal({
      errors: { hashtags: "At least one hashtag is required" },
    });

    expect(screen.getByText("At least one hashtag is required")).toBeInTheDocument();
  });
});

describe("KudoModal — image field", () => {
  it("should display images", () => {
    const images: KudoImageItem[] = [
      { id: "1", url: "/image1.jpg", alt: "Image 1" },
      { id: "2", url: "/image2.jpg", alt: "Image 2" },
    ];

    renderKudoModal({ images });

    // Check that remove buttons exist for the images
    const removeButtons = screen.getAllByLabelText(/Xóa ảnh/);
    expect(removeButtons.length).toBeGreaterThanOrEqual(2);
  });

  it("should hide add image button when at 5 images (ID-19, ID-20, ID-38, ID-40)", async () => {
    const images: KudoImageItem[] = Array.from({ length: 5 }, (_, i) => ({
      id: `${i}`,
      url: `/image${i}.jpg`,
      alt: `Image ${i}`,
    }));

    const { rerender } = renderKudoModal({ images });

    // At 5 images, the add button should be hidden
    // Look for buttons that contain both the label text AND "Tối đa 5" (the max count suffix)
    const addImageButtons = screen.queryAllByRole("button");
    const addImageButton = addImageButtons.find((btn) =>
      btn.textContent?.includes("Image") && btn.textContent?.includes("Tối đa 5")
    );
    expect(addImageButton).toBeUndefined();

    // Remove one image and check if button becomes visible
    const removeButtons = screen.getAllByLabelText(/Xóa ảnh/);
    expect(removeButtons.length).toBeGreaterThanOrEqual(5);

    const updatedImages = images.slice(0, 4);

    rerender(
      <KudoModal
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
        recipientOptions={[]}
        recipientQuery=""
        onRecipientQueryChange={vi.fn()}
        selectedRecipient={null}
        onSelectRecipient={vi.fn()}
        titleValue=""
        onTitleChange={vi.fn()}
        hashtagCatalog={[]}
        selectedHashtags={[]}
        onAddHashtag={vi.fn()}
        onRemoveHashtag={vi.fn()}
        onCreateHashtag={vi.fn()}
        images={updatedImages}
        onAddImage={vi.fn()}
        onRemoveImage={vi.fn()}
        isAnonymous={false}
        onAnonymousChange={vi.fn()}
        anonymousName=""
        onAnonymousNameChange={vi.fn()}
      />
    );

    // Now with 4 images, add button should be visible
    const updatedAddImageButtons = screen.queryAllByRole("button");
    const updatedAddImageButton = updatedAddImageButtons.find((btn) =>
      btn.textContent?.includes("Image") && btn.textContent?.includes("Tối đa 5")
    );
    expect(updatedAddImageButton).toBeDefined();
  });

  it("should call onRemoveImage when remove button is clicked", async () => {
    const onRemoveImage = vi.fn();
    const user = userEvent.setup();

    const images: KudoImageItem[] = [
      { id: "1", url: "/image1.jpg", alt: "Image 1" },
    ];

    renderKudoModal({
      images,
      onRemoveImage,
    });

    const removeButton = screen.getByLabelText(/Xóa ảnh.*1/);
    await user.click(removeButton);

    expect(onRemoveImage).toHaveBeenCalledWith("1");
  });

  it("should display image error when provided", () => {
    renderKudoModal({
      errors: { images: "Too many images" },
    });

    expect(screen.getByText("Too many images")).toBeInTheDocument();
  });

  it("should show sample images by default", () => {
    renderKudoModal({ images: KUDO_MODAL_DEFAULT_IMAGES });

    // Check that remove buttons exist for all 5 sample images
    const removeButtons = screen.getAllByLabelText(/Xóa ảnh/);
    expect(removeButtons.length).toBeGreaterThanOrEqual(5);
  });
});

describe("KudoModal — anonymous toggle (ID-41…ID-44)", () => {
  it("should render the anonymous checkbox", () => {
    renderKudoModal();
    const checkbox = screen.getByRole("checkbox", {
      name: /Gửi lời cám ơn và ghi nhận ẩn danh/,
    });
    expect(checkbox).toBeInTheDocument();
  });

  it("should call onAnonymousChange when checkbox is toggled", async () => {
    const onAnonymousChange = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({ onAnonymousChange });

    const checkbox = screen.getByRole("checkbox", {
      name: /Gửi lời cám ơn và ghi nhận ẩn danh/,
    });

    await user.click(checkbox);

    expect(onAnonymousChange).toHaveBeenCalled();
  });

  it("should show anonymous name field when anonymous is true", () => {
    renderKudoModal({ isAnonymous: true });

    const nameInput = screen.getByPlaceholderText("Một người ẩn danh");
    expect(nameInput).toBeInTheDocument();
  });

  it("should hide anonymous name field when anonymous is false", () => {
    renderKudoModal({ isAnonymous: false });

    const nameInput = screen.queryByPlaceholderText("Một người ẩn danh");
    expect(nameInput).not.toBeInTheDocument();
  });

  it("should accept anonymous name value when anonymous is true", () => {
    renderKudoModal({
      isAnonymous: true,
      anonymousName: "A Friend",
    });

    // Just verify the field exists and the prop is accepted
    const nameInput = screen.getByPlaceholderText("Một người ẩn danh") as HTMLInputElement;
    expect(nameInput).toBeInTheDocument();
  });

  it("should call onAnonymousNameChange when name is edited", async () => {
    const onAnonymousNameChange = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({
      isAnonymous: true,
      onAnonymousNameChange,
    });

    const input = screen.getByPlaceholderText("Một người ẩn danh");
    await user.type(input, "John");

    expect(onAnonymousNameChange).toHaveBeenCalled();
  });

  it("should display anonymous name error when provided", () => {
    renderKudoModal({
      isAnonymous: true,
      errors: { anonymousName: "Name is too long" },
    });

    expect(screen.getByText("Name is too long")).toBeInTheDocument();
  });
});

describe("KudoModal — buttons", () => {
  it("should call onCancel when cancel button is clicked", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({ onCancel });

    const cancelButton = screen.getByRole("button", { name: "Hủy" });
    await user.click(cancelButton);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("should call onSubmit when submit button is clicked", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({ onSubmit });

    const submitButton = screen.getByRole("button", { name: "Gửi" });
    await user.click(submitButton);

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("should disable submit button when submitting is true", () => {
    renderKudoModal({ submitting: true });

    const submitButton = screen.getByRole("button", { name: "Gửi" }) as HTMLButtonElement;
    expect(submitButton).toBeDisabled();
  });

  it("should enable submit button when submitting is false", () => {
    renderKudoModal({ submitting: false });

    const submitButton = screen.getByRole("button", { name: "Gửi" }) as HTMLButtonElement;
    expect(submitButton).not.toBeDisabled();
  });
});

describe("KudoModal — toolbar", () => {
  it("should render toolbar buttons for formatting", () => {
    const onToolbarCommand = vi.fn();

    renderKudoModal({
      onToolbarCommand,
      toolbarLabels: {
        bold: "Bold",
        italic: "Italic",
        strikethrough: "Strike",
        "ordered-list": "List",
        link: "Link",
        quote: "Quote",
      },
    });

    // Toolbar buttons should be rendered
    expect(screen.getByLabelText("Bold")).toBeInTheDocument();
    expect(screen.getByLabelText("Italic")).toBeInTheDocument();
  });

  it("should call onToolbarCommand when toolbar button is clicked", async () => {
    const onToolbarCommand = vi.fn();
    const user = userEvent.setup();

    renderKudoModal({
      onToolbarCommand,
      toolbarLabels: {
        bold: "Bold",
      },
    });

    const boldButton = screen.getByLabelText("Bold");
    await user.click(boldButton);

    expect(onToolbarCommand).toHaveBeenCalledWith("bold");
  });

  it("should set aria-pressed based on isToolbarActive", () => {
    const isToolbarActive = (key: string) => key === "bold";

    renderKudoModal({
      isToolbarActive,
      toolbarLabels: {
        bold: "Bold",
        italic: "Italic",
      },
    });

    const boldButton = screen.getByLabelText("Bold");
    const italicButton = screen.getByLabelText("Italic");

    expect(boldButton).toHaveAttribute("aria-pressed", "true");
    expect(italicButton).toHaveAttribute("aria-pressed", "false");
  });
});

describe("KudoModal — error display (ID-50…ID-56)", () => {
  it("should display recipient error", () => {
    renderKudoModal({
      errors: { recipient: "Recipient is required" },
    });

    expect(screen.getByText("Recipient is required")).toBeInTheDocument();
  });

  it("should display title error", () => {
    renderKudoModal({
      errors: { title: "Title is required" },
    });

    expect(screen.getByText("Title is required")).toBeInTheDocument();
  });

  it("should display body error", () => {
    renderKudoModal({
      errors: { body: "Body is too long" },
    });

    expect(screen.getByText("Body is too long")).toBeInTheDocument();
  });

  it("should display multiple errors", () => {
    renderKudoModal({
      errors: {
        recipient: "Recipient required",
        title: "Title required",
        body: "Body required",
      },
    });

    expect(screen.getByText("Recipient required")).toBeInTheDocument();
    expect(screen.getByText("Title required")).toBeInTheDocument();
    expect(screen.getByText("Body required")).toBeInTheDocument();
  });
});

describe("KudoModal — label overrides", () => {
  it("should use custom labels when provided", () => {
    renderKudoModal({
      labels: {
        title: "Custom Title",
        submitLabel: "Custom Submit",
      },
    });

    expect(screen.getByText("Custom Title")).toBeInTheDocument();
    expect(screen.getByText("Custom Submit")).toBeInTheDocument();
  });

  it("should fall back to defaults when labels not provided", () => {
    renderKudoModal();

    expect(screen.getByText("Gửi lời cám ơn và ghi nhận đến đồng đội")).toBeInTheDocument();
    expect(screen.getByText("Gửi")).toBeInTheDocument();
  });
});
