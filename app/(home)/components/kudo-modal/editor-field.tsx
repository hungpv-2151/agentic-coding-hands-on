import type { ReactNode } from "react";
import { EditorToolbar, type ToolbarCommandKey } from "./editor-toolbar";

interface EditorFieldProps {
  communityGuidelinesLabel: string;
  communityGuidelinesHref?: string;
  editorPlaceholder: string;
  mentionHint: string;
  /** Phase 04 injects the Tiptap editor here; undefined renders a disabled placeholder. */
  editorSlot?: ReactNode;
  error?: string;
  /** Forwarded to the toolbar so its buttons drive the injected editor. */
  onToolbarCommand?: (key: ToolbarCommandKey) => void;
  isToolbarActive?: (key: ToolbarCommandKey) => boolean;
  toolbarLabels?: Partial<Record<ToolbarCommandKey, string>>;
}

/**
 * "Nhập kudo" group (Figma node 520:9875): toolbar chrome + the editor body
 * + the "@ + tên" mention hint underneath. The body itself (520:9886,
 * mms_D_text filed) is a slot — this track renders only the disabled
 * placeholder copy from the design; Tiptap lands in Phase 04.
 */
export function EditorField({
  communityGuidelinesLabel,
  communityGuidelinesHref,
  editorPlaceholder,
  mentionHint,
  editorSlot,
  error,
  onToolbarCommand,
  isToolbarActive,
  toolbarLabels,
}: EditorFieldProps) {
  return (
    // mm:I520:11647;520:9875
    <div className="flex flex-col items-stretch gap-1">
      {/* mm:I520:11647;520:9876 */}
      <div
        className={`overflow-hidden rounded-lg border bg-white ${error ? "border-[#CF1322]" : "border-bronze"}`}
      >
        <EditorToolbar
          communityGuidelinesLabel={communityGuidelinesLabel}
          communityGuidelinesHref={communityGuidelinesHref}
          onCommand={onToolbarCommand}
          isActive={isToolbarActive}
          labels={toolbarLabels}
        />

        {/* mm:I520:11647;520:9886 */}
        {editorSlot ?? (
          <p className="min-h-[120px] px-6 py-3 text-base leading-6 font-bold tracking-[0.15px] text-[#999999]">
            {editorPlaceholder}
          </p>
        )}
      </div>

      {error && <p className="text-sm text-[#CF1322]">{error}</p>}

      {/* mm:I520:11647;520:9887 */}
      <p className="pt-2 text-center text-base leading-6 font-bold tracking-[0.5px] text-ink">{mentionHint}</p>
    </div>
  );
}
