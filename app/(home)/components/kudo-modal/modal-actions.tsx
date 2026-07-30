import { IconClose } from "@/components/icons";
import { IconSend } from "./kudo-modal-icons";

interface ModalActionsProps {
  cancelLabel: string;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: () => void;
  submitDisabled?: boolean;
}

/**
 * Footer (Figma node 520:9905, mms_H): "Hủy" (secondary, outlined) + "Gửi"
 * (primary gold, fills remaining width). Mirrors `RulesPanelFooter`'s exact
 * button chrome (same border-bronze/bg-gold/10/bg-gold tokens), since both
 * come from the same Figma "Button" component set (186:1426).
 *
 * mm:I520:11647;520:9906;186:2761 (MM_MEDIA_Close) is byte-identical to the
 * shared `IconClose` in `components/icons.tsx` — reused instead of
 * duplicated per code-rules 5.
 */
export function ModalActions({ cancelLabel, submitLabel, onCancel, onSubmit, submitDisabled = false }: ModalActionsProps) {
  return (
    // mm:I520:11647;520:9905
    <div className="flex w-full flex-col gap-4 sm:flex-row">
      {/* mm:I520:11647;520:9906 */}
      <button
        type="button"
        onClick={onCancel}
        className="flex items-center justify-center gap-2 rounded border border-bronze bg-gold/10 px-10 py-4 text-base font-bold leading-6 tracking-[0.15px] text-ink transition-colors duration-200 hover:border-gold hover:bg-gold/20"
      >
        <IconClose width={24} height={24} aria-hidden="true" />
        {cancelLabel}
      </button>

      {/* mm:I520:11647;520:9907 */}
      <button
        type="button"
        onClick={onSubmit}
        disabled={submitDisabled}
        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gold px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] text-ink transition-all duration-200 hover:bg-white hover:shadow-[0_4px_10px_0_rgba(0,0,0,0.25)] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none disabled:hover:bg-gold"
      >
        {submitLabel}
        <IconSend width={24} height={24} aria-hidden="true" />
      </button>
    </div>
  );
}
