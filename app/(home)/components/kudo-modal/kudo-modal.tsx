"use client";

import { montserrat } from "@/styles/fonts";
import { useModalDialog } from "@/utils/use-modal-dialog";
import { AnonymousToggle } from "./anonymous-toggle";
import { EditorField } from "./editor-field";
import { HashtagField } from "./hashtag-field";
import { ImageField } from "./image-field";
import { ModalActions } from "./modal-actions";
import { RecipientField } from "./recipient-field";
import { TitleField } from "./title-field";
import type { KudoModalLabels, KudoModalProps } from "./kudo-modal-types";

const DEFAULT_LABELS: KudoModalLabels = {
  title: "Gửi lời cám ơn và ghi nhận đến đồng đội",
  recipientLabel: "Người nhận",
  recipientPlaceholder: "Tìm kiếm",
  titleFieldLabel: "Danh hiệu",
  titleFieldPlaceholder: "Dành tặng một danh hiệu cho đồng đội",
  titleHintExample: "Ví dụ: Người truyền động lực cho tôi.",
  titleHintUsage: "Danh hiệu sẽ hiển thị làm tiêu đề Kudos của bạn.",
  communityGuidelinesLabel: "Tiêu chuẩn cộng đồng",
  editorPlaceholder: "Hãy gửi gắm lời cám ơn và ghi nhận đến đồng đội tại đây nhé! ",
  mentionHint: "Bạn có thể “@ + tên” để nhắc tới đồng nghiệp khác",
  hashtagLabel: "Hashtag",
  imageLabel: "Image",
  maxCountSuffix: "Tối đa 5",
  anonymousLabel: "Gửi lời cám ơn và ghi nhận ẩn danh",
  // Anonymous-name copy has no spec item (clarifications.md flags it as
  // under-specified) — provisional, overridable once the design owner answers.
  anonymousNameLabel: "Tên hiển thị (không bắt buộc)",
  anonymousNamePlaceholder: "Một người ẩn danh",
  removeHashtagAriaLabel: "Xóa hashtag",
  removeImageAriaLabel: "Xóa ảnh",
  cancelLabel: "Hủy",
  submitLabel: "Gửi",
};

// Design's own "Sample Image" placeholder (Figma node 662:9197;256:4717,
// dedup'd across all 5 slots) — used as the standalone-preview default so
// the images row renders the same max-reached look the frame documents.
const SAMPLE_IMAGE_SRC = "/assets/images/kudo-sample-image.png";
const DEFAULT_IMAGES = Array.from({ length: 5 }, (_, index) => ({
  id: `sample-${index}`,
  url: SAMPLE_IMAGE_SRC,
  alt: "",
}));

/**
 * "Viết Kudo" modal (Figma node 520:11602 → instance 520:11647, MoMorph
 * screen ihQ26W78P2). Fully controlled/presentational, mirroring
 * `RulesPanel`'s contract: no internal open/close state, no portal — the
 * caller mounts this only while the modal should be visible.
 *
 * `useModalDialog` supplies Escape-to-close, body scroll lock, focus trap,
 * and focus restore, matching every other modal in this app.
 *
 * Recipient/hashtag catalogs and images are empty by default — the design
 * shows only placeholder/empty states for those fields, so no data is
 * invented. The image row defaults to the design's 5 sample thumbnails
 * since that IS the design's own mock content (see `DEFAULT_IMAGES`).
 */
export function KudoModal({
  onCancel,
  onSubmit,
  submitting = false,
  recipientOptions,
  recipientQuery,
  onRecipientQueryChange,
  selectedRecipient,
  onSelectRecipient,
  titleValue,
  onTitleChange,
  editorSlot,
  communityGuidelinesHref,
  onToolbarCommand,
  isToolbarActive,
  toolbarLabels,
  hashtagCatalog,
  selectedHashtags,
  onAddHashtag,
  onRemoveHashtag,
  onCreateHashtag,
  images,
  onAddImage,
  onRemoveImage,
  isAnonymous,
  onAnonymousChange,
  anonymousName,
  onAnonymousNameChange,
  errors = {},
  labels: labelOverrides,
}: KudoModalProps) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const dialogRef = useModalDialog<HTMLDivElement>(onCancel);

  return (
    // mm:520:11647 (backdrop — closing on a backdrop click is a modal
    // convention, not a MoMorph spec requirement; "Hủy" and Escape remain
    // the specified ways out)
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-ink/70 p-4" onClick={onCancel}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="kudo-modal-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={`${montserrat.className} flex max-h-[90vh] w-full max-w-[752px] flex-col gap-6 overflow-y-auto rounded-3xl bg-[#FFF8E1] p-6 outline-none sm:gap-8 sm:p-10`}
      >
        {/* mm:I520:11647;520:9870 */}
        <h2 id="kudo-modal-title" className="text-[28px] leading-9 font-bold text-ink sm:text-[32px] sm:leading-10">
          {labels.title}
        </h2>

        <RecipientField
          label={labels.recipientLabel}
          placeholder={labels.recipientPlaceholder}
          noResultsLabel={labels.noRecipientResults}
          options={recipientOptions}
          query={recipientQuery}
          onQueryChange={onRecipientQueryChange}
          selected={selectedRecipient}
          onSelect={onSelectRecipient}
          error={errors.recipient}
        />

        <TitleField
          label={labels.titleFieldLabel}
          placeholder={labels.titleFieldPlaceholder}
          hintExample={labels.titleHintExample}
          hintUsage={labels.titleHintUsage}
          value={titleValue}
          onChange={onTitleChange}
          error={errors.title}
        />

        {/* mm:I520:11647;520:9874 */}
        <div className="flex flex-col gap-6">
          <EditorField
            communityGuidelinesLabel={labels.communityGuidelinesLabel}
            communityGuidelinesHref={communityGuidelinesHref}
            editorPlaceholder={labels.editorPlaceholder}
            mentionHint={labels.mentionHint}
            editorSlot={editorSlot}
            error={errors.body}
            onToolbarCommand={onToolbarCommand}
            isToolbarActive={isToolbarActive}
            toolbarLabels={toolbarLabels}
          />

          <HashtagField
            label={labels.hashtagLabel}
            maxCountSuffix={labels.maxCountSuffix}
            removeAriaLabel={labels.removeHashtagAriaLabel}
            catalog={hashtagCatalog}
            selected={selectedHashtags}
            onAdd={onAddHashtag}
            onRemove={onRemoveHashtag}
            onCreate={onCreateHashtag}
            error={errors.hashtags}
          />

          <ImageField
            label={labels.imageLabel}
            maxCountSuffix={labels.maxCountSuffix}
            removeAriaLabel={labels.removeImageAriaLabel}
            images={images}
            onAdd={onAddImage}
            onRemove={onRemoveImage}
            error={errors.images}
          />
        </div>

        <AnonymousToggle
          label={labels.anonymousLabel}
          nameLabel={labels.anonymousNameLabel}
          namePlaceholder={labels.anonymousNamePlaceholder}
          checked={isAnonymous}
          onCheckedChange={onAnonymousChange}
          name={anonymousName}
          onNameChange={onAnonymousNameChange}
          nameError={errors.anonymousName}
        />

        <ModalActions
          cancelLabel={labels.cancelLabel}
          submitLabel={labels.submitLabel}
          onCancel={onCancel}
          onSubmit={onSubmit}
          submitDisabled={submitting}
        />
      </div>
    </div>
  );
}

// Exported so a preview/demo harness can reuse the design's own sample
// thumbnails without duplicating the asset path.
export const KUDO_MODAL_DEFAULT_IMAGES = DEFAULT_IMAGES;
