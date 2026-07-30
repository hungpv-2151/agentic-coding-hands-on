import {
  IconBold,
  IconEditorLink,
  IconItalic,
  IconOrderedList,
  IconQuote,
  IconStrikethrough,
} from "./kudo-modal-icons";

const TOOLBAR_BUTTONS = [
  { key: "bold", Icon: IconBold, label: "Bold" },
  { key: "italic", Icon: IconItalic, label: "Italic" },
  { key: "strikethrough", Icon: IconStrikethrough, label: "Strikethrough" },
  { key: "ordered-list", Icon: IconOrderedList, label: "Ordered list" },
  { key: "link", Icon: IconEditorLink, label: "Link" },
  { key: "quote", Icon: IconQuote, label: "Quote" },
] as const;

export type ToolbarCommandKey = (typeof TOOLBAR_BUTTONS)[number]["key"];

interface EditorToolbarProps {
  communityGuidelinesLabel: string;
  communityGuidelinesHref?: string;
  /** Phase 04: run the formatting command for this button. */
  onCommand?: (key: ToolbarCommandKey) => void;
  /** Phase 04: whether the mark is active at the caret, for the pressed state. */
  isActive?: (key: ToolbarCommandKey) => boolean;
  /** Localized accessible names; falls back to the English defaults above. */
  labels?: Partial<Record<ToolbarCommandKey, string>>;
}

/**
 * Toolbar chrome only (Figma node 520:9877, mms_C_Chức năng): Bold / Italic /
 * Strikethrough / ordered-list / link / quote, plus the "Tiêu chuẩn cộng
 * đồng" link right-aligned. No `onClick` wiring — Phase 04 (Tiptap) replaces
 * this with live formatting commands bound to its own editor instance; these
 * six buttons are presentational placeholders that match the design 1:1.
 *
 * Spec `C` is metadata-stale ("Trường chọn 'Người nhận'" / `required=true`)
 * per clarifications.md — its description and children `C.1`-`C.6` are
 * unambiguously this toolbar, so the stale spec fields are ignored here.
 */
export function EditorToolbar({
  communityGuidelinesLabel,
  communityGuidelinesHref,
  onCommand,
  isActive,
  labels,
}: EditorToolbarProps) {
  return (
    // mm:I520:11647;520:9877
    <div className="flex flex-wrap items-center justify-between border-b border-bronze">
      <div className="flex flex-wrap">
        {TOOLBAR_BUTTONS.map(({ key, Icon, label }, index) => {
          const active = isActive?.(key) ?? false;

          return (
            // mm:I520:11647;520:9881 (bold) / 662:11119 (italic) / 662:11213 (strike)
            // mm:662:10376 (ordered list) / 662:10507 (link) / 662:10647 (quote)
            <button
              key={key}
              type="button"
              aria-label={labels?.[key] ?? label}
              // `aria-pressed` is what tells a screen reader the mark is on;
              // the gold background alone conveys it to sighted users only.
              aria-pressed={active}
              onMouseDown={(event) => {
                // Keep focus in the editor: a button stealing it would collapse
                // the selection the command is about to format.
                event.preventDefault();
                onCommand?.(key);
              }}
              className={`flex h-10 items-center justify-center border-bronze px-4 py-2.5 transition-colors duration-200 hover:bg-gold/10 ${
                index > 0 ? "border-l" : ""
              } ${active ? "bg-gold/30 text-ink" : "text-ink"}`}
            >
              <Icon width={24} height={24} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* mm:I520:11647;3053:11619 */}
      <a
        href={communityGuidelinesHref}
        className="px-4 py-2.5 text-base leading-6 font-bold tracking-[0.15px] text-[#E46060] underline"
      >
        {communityGuidelinesLabel}
      </a>
    </div>
  );
}
