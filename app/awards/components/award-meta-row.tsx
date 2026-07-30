import type { ReactNode } from "react";
import { IconDiamond, IconLicense } from "@/components/icons";
import type { AwardPrize, AwardQuantity } from "@/types/awards";

/**
 * Icon + label pair shared by both meta rows (Figma "Frame 442" / "Frame 497":
 * 24px glyph, 16px gap, 24/32 label). The glyph stays white while the label is
 * gold — that contrast is explicit in the design, not inherited from the label.
 */
function MetaLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span className="shrink-0 text-white">{icon}</span>
      <span className="text-2xl font-bold leading-8 text-gold">{children}</span>
    </div>
  );
}

interface AwardQuantityRowProps {
  /** e.g. "Số lượng giải thưởng:" — locale-supplied. */
  label: string;
  quantity: AwardQuantity;
}

/**
 * "Số lượng giải thưởng: 10 Cá nhân" (mm:I313:8467;214:2533) — one row: gem
 * glyph, gold label, then the 36/44 count with its small unit caption beside
 * it. The unit keeps its own 14/20 scale and wraps inside a 60px box in the
 * design, so it is capped rather than baseline-matched to the count.
 */
export function AwardQuantityRow({ label, quantity }: AwardQuantityRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <MetaLabel icon={<IconDiamond width={24} height={24} />}>{label}</MetaLabel>
      {/* mm:I313:8467;214:3552 */}
      <div className="flex items-center gap-2">
        <span className="text-4xl font-bold leading-[44px] text-white">{quantity.value}</span>
        <span className="max-w-[60px] text-sm font-bold leading-5 tracking-[0.1px] text-white">
          {quantity.unit}
        </span>
      </div>
    </div>
  );
}

interface AwardPrizeBlockProps {
  /** e.g. "Giá trị giải thưởng:" — locale-supplied. */
  label: string;
  prize: AwardPrize;
}

/**
 * "Giá trị giải thưởng:" block (mm:I313:8467;214:2541) — stacked at 16px: label
 * row, the 36/44 money figure, then an optional qualifier. Best Manager and MVP
 * carry no qualifier in the design, hence the guard.
 */
export function AwardPrizeBlock({ label, prize }: AwardPrizeBlockProps) {
  return (
    <div className="flex w-full flex-col gap-4">
      <MetaLabel icon={<IconLicense width={24} height={24} />}>{label}</MetaLabel>
      <p className="text-4xl font-bold leading-[44px] text-white">{prize.value}</p>
      {prize.note ? (
        <p className="text-sm font-bold leading-5 tracking-[0.1px] text-white">{prize.note}</p>
      ) : null}
    </div>
  );
}

/**
 * "Hoặc" divider between two prize tiers (mm:313:8498). Only Signature 2025 -
 * Creator has a second tier. Both the word and the rule use the divider grey,
 * so the separator reads as structure rather than as copy.
 */
export function AwardPrizeSeparator({ label }: { label: string }) {
  return (
    <div className="flex w-full items-center gap-2">
      <span className="text-sm font-bold leading-5 tracking-[0.1px] text-divider">{label}</span>
      <div className="h-px flex-1 bg-divider" />
    </div>
  );
}
