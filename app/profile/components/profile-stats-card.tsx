"use client";

import type { SVGProps } from "react";
import type { ProfileStats } from "@/types/profile";
import { BoardStatRow } from "@/app/kudos/components/board-stat-row";

/** Every user-visible string this card renders — no copy is hardcoded here. */
export interface ProfileStatsLabels {
  kudosReceived: string;
  kudosSent: string;
  heartsReceived: string;
  secretBoxesOpened: string;
  secretBoxesUnopened: string;
  openSecretBox: string;
}

export interface ProfileStatsCardProps {
  stats: ProfileStats;
  labels: ProfileStatsLabels;
  onOpenSecretBox: () => void;
  /** Always `false` today — the prize system is deferred (clarifications.md). */
  secretBoxEnabled: boolean;
}

/** Own copy of the board sidebar's icon (board-sidebar.tsx, mm:186:1766) —
 * inlined per code-rules 2a rather than shared. */
function IconOpenGift(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M22.5 10.3698L19.76 8.77984C20 8.56984 20.23 8.29984 20.4 7.99984C21.23 6.56984 20.74 4.72984 19.3 3.89984C18.44 3.39984 17.43 3.39984 16.58 3.75984L16.59 3.74984L15.71 4.13984L15.6 3.17984L15.59 3.18984C15.5 2.27984 14.97 1.39984 14.11 0.899841C12.67 0.0748415 10.84 0.569842 10 1.99984C9.83 2.29984 9.72 2.62984 9.66 2.94984L6.91 1.36984C5.95 0.819842 4.73 1.13984 4.18 2.09984L2.68 4.69984C2.4 5.17984 2.57 5.78984 3.05 6.05984L4.78 7.05984L9 9.49984H2.5V19.4998C2.5 20.6098 3.4 21.4998 4.5 21.4998H20.5C21.61 21.4998 22.5 20.6098 22.5 19.4998V14.3698L23.23 13.0998C23.78 12.1398 23.46 10.9198 22.5 10.3698ZM16.94 5.99984C17.21 5.49984 17.83 5.35984 18.3 5.62984C18.78 5.90984 18.95 6.49984 18.67 6.99984C18.39 7.49984 17.78 7.63984 17.3 7.36984C16.83 7.08984 16.66 6.49984 16.94 5.99984ZM14.57 8.09984L21.5 12.0998L20.5 13.8298L13.57 9.82984L14.57 8.09984ZM11.5 19.4998H4.5V11.4998H11.5V19.4998ZM11.84 8.82984L4.91 4.82984L5.91 3.09984L12.84 7.09984L11.84 8.82984ZM12.11 4.36984C11.63 4.08984 11.47 3.49984 11.74 2.99984C12 2.49984 12.63 2.35984 13.11 2.62984C13.59 2.90984 13.75 3.49984 13.47 3.99984C13.2 4.49984 12.59 4.63984 12.11 4.36984ZM13.5 19.4998V12.0998L20.5 16.1398V19.4998H13.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * "Thống kê" (Figma `mms_B_Thống kê`, node 362:5073) — the viewer's own
 * profile stats card. Same five rows + "Mở Secret Box" button as the Kudos
 * board sidebar (`BoardSidebar`, board-sidebar.tsx), composed from
 * `BoardStatRow` per the phase's Reuse list rather than a second row
 * component. `stats` types as `ProfileStats` (types/profile.ts) — a
 * deliberately distinct type from `BoardStats` even though the two share
 * every field name, because this card's labels are second-person ("bạn")
 * and therefore only ever true for the caller's own profile.
 *
 * On another Sunner's profile this card's whole slot is replaced by
 * `ProfileWriteBar` — that swap is the caller's job
 * (`app/profile/profile-screen.tsx`, branching on `ProfileView.stats`), not
 * this component's.
 */
export function ProfileStatsCard({ stats, labels, onOpenSecretBox, secretBoxEnabled }: ProfileStatsCardProps) {
  return (
    // mm:362:5073 / mm:362:5074 (Thống kê)
    <div className="w-full max-w-[680px] rounded-[17px] border border-bronze bg-surface-dropdown p-6 sm:p-10">
      {/* mm:362:5075 (Nội dung) */}
      <div className="flex w-full flex-col items-center gap-4">
        {/* mm:362:5076 */}
        <BoardStatRow label={labels.kudosReceived} value={String(stats.kudosReceived)} />
        {/* mm:362:5077 */}
        <BoardStatRow label={labels.kudosSent} value={String(stats.kudosSent)} />
        {/* mm:362:5078 */}
        <BoardStatRow label={labels.heartsReceived} value={String(stats.heartsReceived)} />

        {/* mm:362:5079 */}
        <hr className="h-px w-full border-0 bg-divider" />

        {/* mm:362:5080 */}
        <BoardStatRow label={labels.secretBoxesOpened} value={String(stats.secretBoxesOpened)} />
        {/* mm:362:5081 */}
        <BoardStatRow label={labels.secretBoxesUnopened} value={String(stats.secretBoxesUnopened)} />

        {/* mm:362:5082 */}
        <button
          type="button"
          onClick={onOpenSecretBox}
          disabled={!secretBoxEnabled}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-4 py-4 text-[22px] leading-7 font-bold text-ink transition-all duration-200 hover:bg-white hover:shadow-[0_4px_10px_0_rgba(0,0,0,0.25)] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none disabled:hover:bg-gold"
        >
          {labels.openSecretBox}
          <IconOpenGift width={24} height={24} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
