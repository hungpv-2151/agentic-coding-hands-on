import type { PrizeRecipient } from "@/types/kudos-board";

interface LeaderboardListProps {
  /** "10 SUNNER NHẬN QUÀ MỚI NHẤT" (D.3.1) — supplied by the caller, not hardcoded. */
  title: string;
  /** "Chưa có dữ liệu" — shown when `recipients` is empty (TC d662780b). */
  emptyLabel: string;
  recipients: PrizeRecipient[];
  onPersonClick: (profileId: string) => void;
  /**
   * Optional hover hook for a profile preview (spec D.3.2: "Hover tên/avatar:
   * hiển thị preview profile"). No preview popover exists anywhere in this
   * codebase yet and none is designed here, so this component only exposes
   * the callback — building the preview UI itself is out of scope.
   */
  onPersonHover?: (profileId: string) => void;
}

const AVATAR_FALLBACK = "/kudos/avatar-placeholder.png";

/**
 * "10 SUNNER NHẬN QUÀ MỚI NHẤT" (Figma frame `D.3`, 2940:13510): a title over
 * a vertical list of up to 10 prize recipients (avatar + gold name + prize
 * line). `recentPrizes` is `[]` until the prize system ships (see
 * clarifications.md), so the empty branch below is what's actually exercised
 * today — the populated branch is what proves it's correct and what a later
 * plan fills in.
 *
 * The design's spec `D` also names a second list ("10 SUNNER CÓ SỰ THĂNG
 * HẠNG MỚI NHẤT"); the Figma frame itself only contains this one, and per
 * the plan's out-of-scope list the design wins.
 */
export function LeaderboardList({
  title,
  emptyLabel,
  recipients,
  onPersonClick,
  onPersonHover,
}: LeaderboardListProps) {
  return (
    // mm:2940:13510
    <section className="flex w-full flex-col items-start gap-2.5 self-stretch rounded-[17px] border border-bronze bg-surface-dropdown py-6 pr-4 pl-6">
      {/* mm:2940:13512 */}
      <div className="flex w-full flex-col items-center justify-center gap-4">
        {/* mm:2940:13513 */}
        <h3 className="w-full text-center text-[22px] leading-7 font-bold text-gold">{title}</h3>

        {recipients.length === 0 ? (
          <p className="w-full py-2 text-center text-base font-bold text-white/60">{emptyLabel}</p>
        ) : (
          // mm:2940:13514
          <div className="flex w-full items-start gap-4">
            {/* mm:2940:13515 */}
            <ul className="flex max-h-96 w-full flex-1 flex-col gap-4 overflow-y-auto">
              {recipients.map((recipient) => (
                <li key={recipient.profileId}>
                  {/* mm:2940:13516 (dedup'd — same layout for D.3.2..D.3.6) */}
                  <button
                    type="button"
                    onClick={() => onPersonClick(recipient.profileId)}
                    onMouseEnter={() => onPersonHover?.(recipient.profileId)}
                    onFocus={() => onPersonHover?.(recipient.profileId)}
                    className="flex w-full items-center gap-2 text-left"
                  >
                    <span className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-[1.87px] border-white">
                      {/* eslint-disable-next-line @next/next/no-img-element -- remote/signed avatar host isn't configured in next.config images.remotePatterns */}
                      <img
                        src={recipient.avatarUrl ?? AVATAR_FALLBACK}
                        alt=""
                        width={64}
                        height={64}
                        className="h-full w-full object-cover"
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                      <span className="w-full truncate text-[22px] leading-7 font-bold text-gold">
                        {recipient.fullName}
                      </span>
                      <span className="w-full text-right text-base leading-6 font-bold tracking-[0.15px] text-white">
                        {recipient.prizeLabel}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {/* mm:2940:13521 — decorative scroll-track accent from the design;
                not a functional custom scrollbar (the <ul> above scrolls natively). */}
            <span aria-hidden="true" className="hidden h-[245px] w-0.5 shrink-0 rounded-lg bg-[#999999] sm:block" />
          </div>
        )}
      </div>
    </section>
  );
}
