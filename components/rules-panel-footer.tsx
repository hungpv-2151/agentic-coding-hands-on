import { montserrat } from "@/styles/fonts";
import { IconClose, IconPen } from "@/components/icons";

interface RulesPanelFooterProps {
  closeLabel: string;
  writeKudosLabel: string;
  onClose: () => void;
  onWriteKudos: () => void;
  writeKudosDisabled?: boolean;
}

/**
 * Footer actions (Figma node 3204:6092 "B_Button"): "Đóng" (secondary,
 * outlined, auto width) + "Viết KUDOS" (primary gold, fills remaining
 * width). Purely presentational — click handlers are forwarded by the
 * caller, which also owns the `writeKudosDisabled` gating logic.
 */
export function RulesPanelFooter({
  closeLabel,
  writeKudosLabel,
  onClose,
  onWriteKudos,
  writeKudosDisabled = false,
}: RulesPanelFooterProps) {
  return (
    // mm:3204:6092
    <div className={`${montserrat.className} flex shrink-0 items-center gap-4`}>
      {/* mm:3204:6093 */}
      <button
        type="button"
        onClick={onClose}
        className="flex items-center gap-2 rounded border border-bronze bg-gold/10 px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] text-white transition-colors duration-200 hover:border-gold hover:bg-gold/20"
      >
        <IconClose width={24} height={24} aria-hidden="true" />
        {closeLabel}
      </button>

      {/* mm:3204:6094 */}
      <button
        type="button"
        onClick={onWriteKudos}
        disabled={writeKudosDisabled}
        className="flex flex-1 items-center justify-center gap-2 rounded bg-gold px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] text-ink transition-all duration-200 hover:bg-white hover:shadow-[0_4px_10px_0_rgba(0,0,0,0.25)] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none disabled:hover:bg-gold"
      >
        <IconPen width={24} height={24} aria-hidden="true" />
        {writeKudosLabel}
      </button>
    </div>
  );
}
