/**
 * Local prop/data types for the "Viết Kudo" modal (Figma node 520:11602,
 * MoMorph screen ihQ26W78P2). Kept inside `kudo-modal/` rather than the
 * shared `types/` directory — this track owns UI only, another track owns
 * `types/` and will wire real data through the same shapes in Phase 05.
 */

import type { ToolbarCommandKey } from "./editor-toolbar";

export type { ToolbarCommandKey };

/** One selectable Sunner in the "Người nhận" search dropdown. */
export interface KudoRecipientOption {
  id: string;
  name: string;
}

/** One entry in the curated hashtag catalog, or a chip already attached. */
export interface KudoHashtagOption {
  id: string;
  label: string;
}

/** One image already attached to the Kudo (already-uploaded preview URL). */
export interface KudoImageItem {
  id: string;
  url: string;
  alt?: string;
}

/** Per-field validation messages. Only rendered when set. */
export interface KudoModalErrors {
  recipient?: string;
  title?: string;
  body?: string;
  hashtags?: string;
  images?: string;
  anonymousName?: string;
}

/** Every user-facing string the modal renders, all overridable by the caller. */
export interface KudoModalLabels {
  title: string;
  recipientLabel: string;
  recipientPlaceholder: string;
  /** Rendered under the recipient dropdown only when the query yields no options. */
  noRecipientResults?: string;
  titleFieldLabel: string;
  titleFieldPlaceholder: string;
  titleHintExample: string;
  titleHintUsage: string;
  communityGuidelinesLabel: string;
  editorPlaceholder: string;
  mentionHint: string;
  hashtagLabel: string;
  imageLabel: string;
  /** Shared "Tối đa 5" suffix shown under both the hashtag and image add buttons. */
  maxCountSuffix: string;
  anonymousLabel: string;
  anonymousNameLabel: string;
  anonymousNamePlaceholder: string;
  removeHashtagAriaLabel: string;
  removeImageAriaLabel: string;
  cancelLabel: string;
  submitLabel: string;
}

export interface KudoModalProps {
  onCancel: () => void;
  onSubmit: () => void;
  submitting?: boolean;

  recipientOptions: KudoRecipientOption[];
  recipientQuery: string;
  onRecipientQueryChange: (value: string) => void;
  selectedRecipient: KudoRecipientOption | null;
  onSelectRecipient: (recipient: KudoRecipientOption) => void;

  titleValue: string;
  onTitleChange: (value: string) => void;

  /** Phase 04 injects the Tiptap editor here. Undefined renders a disabled placeholder. */
  editorSlot?: React.ReactNode;
  communityGuidelinesHref?: string;
  /**
   * Toolbar wiring for the injected editor. The toolbar is rendered inside this
   * modal but the editor instance is owned by the caller (both the buttons and
   * the editing surface need the same instance), so the commands are passed in.
   */
  onToolbarCommand?: (key: ToolbarCommandKey) => void;
  isToolbarActive?: (key: ToolbarCommandKey) => boolean;
  toolbarLabels?: Partial<Record<ToolbarCommandKey, string>>;

  hashtagCatalog: KudoHashtagOption[];
  selectedHashtags: KudoHashtagOption[];
  onAddHashtag: (hashtag: KudoHashtagOption) => void;
  onRemoveHashtag: (hashtagId: string) => void;
  /** Typing a value absent from the catalog and confirming creates a new hashtag. */
  onCreateHashtag: (label: string) => void;

  images: KudoImageItem[];
  /** Caller owns the upload; this only forwards the browser file picker's result. */
  onAddImage: (files: FileList) => void;
  onRemoveImage: (imageId: string) => void;

  isAnonymous: boolean;
  onAnonymousChange: (value: boolean) => void;
  anonymousName: string;
  onAnonymousNameChange: (value: string) => void;

  errors?: KudoModalErrors;
  labels?: Partial<KudoModalLabels>;
}
