interface BoardStatRowProps {
  label: string;
  value: string;
}

/**
 * One label/value line in the sidebar stats block (Figma component instance
 * `256:6756`, e.g. D.1.2 "Số Kudos bạn nhận được: 25"). `value` arrives
 * pre-formatted — including the signed-out "—" placeholder computed by
 * `BoardSidebar` — so this stays a pure label+value renderer with no
 * knowledge of auth state or number formatting.
 */
export function BoardStatRow({ label, value }: BoardStatRowProps) {
  return (
    // mm:256:6756
    <div className="flex h-10 w-full items-center justify-between gap-2">
      <span className="text-[22px] leading-7 font-bold text-white">{label}</span>
      <span className="text-right text-[32px] leading-10 font-bold text-gold">{value}</span>
    </div>
  );
}
