import type { SVGProps } from "react";
import type { BoardStats, PrizeRecipient } from "@/types/kudos-board";
import { BoardStatRow } from "./board-stat-row";
import { LeaderboardList } from "./leaderboard-list";

/** Every user-visible string this sidebar renders — no copy is hardcoded here. */
export interface BoardSidebarLabels {
  kudosReceived: string;
  kudosSent: string;
  heartsReceived: string;
  secretBoxesOpened: string;
  secretBoxesUnopened: string;
  openSecretBox: string;
  leaderboardTitle: string;
  leaderboardEmpty: string;
}

interface BoardSidebarProps {
  /**
   * Null for a signed-out visitor. The five stat rows fall back to "—"
   * rather than a misleading `0` in that case (per the locked decision in
   * clarifications.md — the phase file's contract lists `BoardStats`
   * non-nullable, but the signed-out case is explicit and needs this).
   */
  stats: BoardStats | null;
  /** Rendered by `LeaderboardList`; `[]` until the prize system ships. */
  recentPrizes: PrizeRecipient[];
  onOpenSecretBox: () => void;
  /** Always `false` today — the prize system is deferred (clarifications.md). */
  secretBoxEnabled: boolean;
  /** Avatar/name click on any leaderboard row (TC 6b1e2359, spec D.3.2). */
  onPersonClick: (profileId: string) => void;
  onPersonHover?: (profileId: string) => void;
  labels: BoardSidebarLabels;
}

/** Figma-authored glyph for a missing value (spec: signed-out ≠ 0), not translated copy. */
const SIGNED_OUT_PLACEHOLDER = "—";

function formatStat(value: number | null): string {
  return value === null ? SIGNED_OUT_PLACEHOLDER : String(value);
}

/** Inlined per code-rules 2a: exported as `fill="white"`, recolored via `currentColor`. mm:186:1766 */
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
 * Right sidebar (Figma frame `D`, 2940:13488): sticky, scrolls independently
 * of the feed. Holds the stats block (`D.1`, five rows + the "Mở Secret Box"
 * button) and the prize leaderboard (`D.3`).
 *
 * Computing the stats is phase 07's job (`utils/kudos/board-stats.ts`); this
 * component only renders whatever it is handed.
 */
export function BoardSidebar({
  stats,
  recentPrizes,
  onOpenSecretBox,
  secretBoxEnabled,
  onPersonClick,
  onPersonHover,
  labels,
}: BoardSidebarProps) {
  return (
    // mm:2940:13488
    <aside className="relative flex w-full max-w-[422px] flex-col items-start gap-6 self-start lg:sticky lg:top-24 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
      {/* mm:2940:13489 */}
      <div className="flex w-full flex-col items-start gap-2.5 rounded-[17px] border border-bronze bg-surface-dropdown p-6">
        {/* mm:2940:13490 */}
        <div className="flex w-full flex-col items-center justify-center gap-4">
          {/* mm:2940:13491 */}
          <BoardStatRow label={labels.kudosReceived} value={formatStat(stats ? stats.kudosReceived : null)} />
          {/* mm:2940:13492 */}
          <BoardStatRow label={labels.kudosSent} value={formatStat(stats ? stats.kudosSent : null)} />
          {/* mm:3241:14882 */}
          <BoardStatRow label={labels.heartsReceived} value={formatStat(stats ? stats.heartsReceived : null)} />

          {/* mm:2940:13494 */}
          <hr className="h-px w-full border-0 bg-divider" />

          {/* mm:2940:13495 */}
          <BoardStatRow
            label={labels.secretBoxesOpened}
            value={formatStat(stats ? stats.secretBoxesOpened : null)}
          />
          {/* mm:2940:13496 */}
          <BoardStatRow
            label={labels.secretBoxesUnopened}
            value={formatStat(stats ? stats.secretBoxesUnopened : null)}
          />

          {/* mm:2940:13497 */}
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

      <LeaderboardList
        title={labels.leaderboardTitle}
        emptyLabel={labels.leaderboardEmpty}
        recipients={recentPrizes}
        onPersonClick={onPersonClick}
        onPersonHover={onPersonHover}
      />
    </aside>
  );
}
