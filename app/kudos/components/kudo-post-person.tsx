import Image from "next/image";
import type { BoardPerson, HoaThiCount } from "@/types/kudos-board";
import { HeroBadge } from "@/components/hero-badge";

export interface KudoPostPersonProps {
  /** Null when this slot is the anonymous sender — `types/kudos-board.ts`. */
  person: BoardPerson | null;
  /** The sender's chosen alias; only read when `person` is null. */
  anonymousName?: string | null;
  /** Spec B.3.2 hover-tooltip copy for the hoa-thị star count — from props,
   * not hardcoded, since it is the same three-tier explanation for every card. */
  hoaThiTooltip: string;
}

/** Mirrors the write-path's `anonymous.nameFallback` copy (`locales/*\/kudos.json`)
 * for the same concept — an anonymous Kudo without a custom alias. The board
 * props contract (`KudoPostCardProps`) has no locale slot yet; phase 09
 * (i18n wiring) is expected to thread a real prop through later. */
const ANONYMOUS_FALLBACK = "Một người ẩn danh";

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L14.9 8.7L22 9.4L16.7 14.1L18.2 21.2L12 17.6L5.8 21.2L7.3 14.1L2 9.4L9.1 8.7L12 2Z"
        fill={filled ? "#FFEA9E" : "none"}
        stroke="#FFEA9E"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** "Số hoa thị" (spec B.3.2/B.3.6) — 0-3 stars keyed on TOTAL Kudos received,
 * a different denominator from the Hero tier badge next to it. Hover reveals
 * the 10/20/50 tooltip regardless of the current count, matching the design. */
function HoaThiStars({ count, tooltip }: { count: HoaThiCount; tooltip: string }) {
  if (count === 0) return null;

  return (
    <span className="group relative flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <StarIcon key={i} filled={i < count} />
      ))}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded bg-ink px-3 py-2 text-xs leading-5 text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100"
      >
        {tooltip}
      </span>
    </span>
  );
}

/**
 * "C.3.1_Thông tin người gửi" / "C.3.3_Thông tin người nhận" (Figma component
 * `256:4830`) — avatar, name, department, Hero tier badge and hoa-thị stars.
 * Reused for both the sender and recipient slot of a Kudo post card.
 */
export function KudoPostPerson({ person, anonymousName, hoaThiTooltip }: KudoPostPersonProps) {
  if (!person) {
    return (
      // mm:I3127:21871;256:4858 (anonymous variant — no photo, no department)
      <div className="flex w-[235px] flex-col items-center justify-center gap-[13px]">
        {/* Deliberately no image src: an anonymous Kudo must never render a
            fallback avatar that could be mistaken for a real photo. */}
        <div className="h-16 w-16 shrink-0 rounded-full border-[1.87px] border-white bg-[#EEE]" />
        <p className="w-full text-center text-base font-bold leading-6 tracking-[0.15px] text-ink">
          {anonymousName || ANONYMOUS_FALLBACK}
        </p>
      </div>
    );
  }

  return (
    // mm:I3127:21871;256:4858
    <div className="flex w-[235px] flex-col items-center justify-center gap-[13px]">
      {/* mm:I3127:21871;256:4858;256:4734 */}
      {person.avatarUrl ? (
        <Image
          src={person.avatarUrl}
          alt={person.fullName ?? ""}
          width={64}
          height={64}
          className="h-16 w-16 shrink-0 rounded-full border-[1.87px] border-white object-cover"
        />
      ) : (
        <div className="h-16 w-16 shrink-0 rounded-full border-[1.87px] border-white bg-[#EEE]" />
      )}

      {/* mm:I3127:21871;256:4858;256:4737 */}
      <div className="flex w-full flex-col items-start gap-[2px]">
        <p className="w-full text-center text-base font-bold leading-6 tracking-[0.15px] text-ink">
          {person.fullName}
        </p>
        {/* mm:I3127:21871;256:4858;256:4741 "Huy hiệu + Sao" */}
        <div className="flex w-full items-center justify-center gap-[10px]">
          {person.department && (
            <span className="text-sm font-bold leading-5 tracking-[0.1px] text-[#999999]">
              {person.department}
            </span>
          )}
          {person.heroTier && <HeroBadge slug={person.heroTier} alt={person.heroTier} />}
          <span className="h-1 w-1 shrink-0 rounded-full bg-[#999999] opacity-40" />
          <HoaThiStars count={person.hoaThi} tooltip={hoaThiTooltip} />
        </div>
      </div>
    </div>
  );
}
