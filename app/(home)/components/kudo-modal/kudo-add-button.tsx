import { IconPlus } from "./kudo-modal-icons";

interface KudoAddButtonProps {
  label: string;
  maxCountSuffix: string;
  onClick: () => void;
}

/**
 * Shared "+ Hashtag" / "+ Image" trigger (Figma nodes 662:8911 and 662:9133 —
 * same component, same two-line label pattern: main label + "Tối đa 5" sub
 * label, plus icon). Extracted once both fields needed it (code-rules 5).
 */
export function KudoAddButton({ label, maxCountSuffix, onClick }: KudoAddButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 rounded-lg border border-bronze bg-white px-2 py-1"
    >
      {/* mm:I520:11647;662:8911;186:2759 / mm:I520:11647;662:9133;186:2759 */}
      <IconPlus width={24} height={24} className="text-[#999999]" aria-hidden="true" />
      <span className="text-left text-[11px] leading-4 font-bold tracking-[0.5px] text-[#999999]">
        {label}
        <br />
        {maxCountSuffix}
      </span>
    </button>
  );
}
