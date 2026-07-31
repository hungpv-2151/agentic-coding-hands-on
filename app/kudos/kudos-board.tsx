"use client";

import type { ComponentProps } from "react";
import type { KudosBoardMessages } from "@/types/i18n";
import type {
  BoardFilterOptions,
  BoardFilters,
  BoardKudo,
  BoardStats,
  HighlightKudo,
  PrizeRecipient,
  SpotlightData,
} from "@/types/kudos-board";
import { Toast } from "@/components/toast";
import { KudoModalContainer } from "@/app/(home)/components/kudo-modal/kudo-modal-container";
import { BoardHero } from "./components/board-hero";
import { SunnerSearch } from "./components/sunner-search";
import { HighlightSection } from "./components/highlight-section";
import { SpotlightSection } from "./components/spotlight-section";
import { AllKudosSection } from "./components/all-kudos-section";
import { BoardSidebar } from "./components/board-sidebar";
import { BoardFeedLoader } from "./components/board-feed-loader";
import { loadMoreBoardFeed } from "./actions";
import { useBoardInteractions } from "./use-board-interactions";

/**
 * The Live Board's interactive shell — layout only.
 *
 * `app/kudos/page.tsx` stays a Server Component and does every read; every
 * behaviour lives in `use-board-interactions.ts`. What is left here is the
 * arrangement of five sections and the wiring between them.
 */

interface KudosBoardProps {
  t: KudosBoardMessages;
  filters: BoardFilters;
  filterOptions: BoardFilterOptions;
  highlights: HighlightKudo[];
  spotlight: SpotlightData;
  initialFeed: BoardKudo[];
  initialCursor: string | null;
  stats: BoardStats | null;
  recentPrizes: PrizeRecipient[];
  isAuthenticated: boolean;
  /** Threaded through to the compose modal, which already ships. */
  kudosModalMessages: ComponentProps<typeof KudoModalContainer>["t"];
}

export function KudosBoard({
  t,
  filters,
  filterOptions,
  highlights,
  spotlight,
  initialFeed,
  initialCursor,
  stats,
  recentPrizes,
  isAuthenticated,
  kudosModalMessages,
}: KudosBoardProps) {
  const board = useBoardInteractions({ t, isAuthenticated });

  return (
    <>
      <BoardHero
        title={t.hero.title}
        writePlaceholder={t.hero.writePlaceholder}
        onWriteClick={board.openCompose}
      >
        <SunnerSearch
          placeholder={t.hero.searchPlaceholder}
          maxLength={100}
          onSearch={board.setSpotlightSearch}
        />
      </BoardHero>

      <HighlightSection
        subtitle={t.eyebrow}
        title={t.highlight.title}
        hashtagLabel={t.filters.hashtag}
        departmentLabel={t.filters.department}
        hashtagOptions={filterOptions.hashtags}
        departmentOptions={filterOptions.departments}
        hashtagValue={filters.hashtag}
        departmentValue={filters.department}
        onHashtagFilterChange={(value) => board.setFilter("hashtag", value)}
        onDepartmentFilterChange={(value) => board.setFilter("department", value)}
        items={board.applyHearts(highlights)}
        onHashtagClick={board.handleHashtagClick}
        onToggleHeart={board.handleHeart}
        onCopyLink={board.handleCopyLink}
      />

      <SpotlightSection
        data={spotlight}
        searchTerm={board.spotlightSearch}
        onNodeClick={board.openKudoDetail}
        labels={{ caption: t.eyebrow, title: t.spotlight.title }}
        cloudLabels={{
          loading: t.spotlight.loading,
          empty: t.spotlight.empty,
          emptyWithData: t.spotlight.empty,
          panLabel: t.spotlight.panZoom,
          zoomLabel: t.spotlight.panZoom,
          toggleAriaLabel: t.spotlight.panZoom,
        }}
      />

      <div className="mx-auto flex w-full max-w-[1224px] flex-col gap-10 px-6 pb-30 sm:px-10 lg:flex-row lg:items-start lg:gap-8 lg:px-9">
        <div className="flex w-full min-w-0 flex-col gap-6">
          {/* A realtime refresh already folds new Kudos in; this is the nudge for a
              reader who has scrolled away from the top and would not otherwise see
              that anything arrived. */}
          {board.pendingCount > 0 && (
            <button
              type="button"
              onClick={board.consumeRealtime}
              className="self-start rounded-full border border-bronze bg-gold/10 px-4 py-2 text-sm font-semibold text-gold"
            >
              {t.live.newKudos.replace("{count}", String(board.pendingCount))} ·{" "}
              {t.live.refresh}
            </button>
          )}

          <BoardFeedLoader
            /**
             * Keyed on the filters so a filter change DISCARDS the pages appended by
             * infinite scroll — they belong to the previous query. A realtime refresh
             * keeps the same key, and therefore keeps the reader's scroll position.
             */
            key={`${filters.hashtag ?? ""}|${filters.department ?? ""}`}
            initialItems={board.applyHearts(initialFeed)}
            initialCursor={initialCursor}
            // The loader pages; the filters belong to the board. Closing over them
            // here means every page goes through the same `getBoardFeed` the initial
            // server render used — same masking, same signing, same ordering.
            loadPage={(cursor) => loadMoreBoardFeed(filters, cursor)}
            heartOverrides={board.heartOverrides}
            loadingLabel={t.allKudos.loadingMore}
            endLabel={t.allKudos.endOfFeed}
            renderFeed={(kudos) => (
              <AllKudosSection
                eyebrow={t.eyebrow}
                title={t.allKudos.title}
                kudos={kudos}
                emptyLabel={t.allKudos.empty}
                hoaThiTooltip={t.card.hoaThiTooltip}
                onHeartToggle={board.handleHeart}
                onCopyLink={board.handleCopyLink}
                onHashtagClick={board.handleHashtagClick}
                onImageOpen={(kudoId) => board.openKudoDetail(kudoId)}
              />
            )}
          />
        </div>

        <BoardSidebar
          stats={stats}
          recentPrizes={recentPrizes}
          secretBoxEnabled={false}
          onOpenSecretBox={() => undefined}
          onPersonClick={board.openProfile}
          labels={{
            kudosReceived: t.sidebar.kudosReceived,
            kudosSent: t.sidebar.kudosSent,
            heartsReceived: t.sidebar.heartsReceived,
            secretBoxesOpened: t.sidebar.secretBoxesOpened,
            secretBoxesUnopened: t.sidebar.secretBoxesUnopened,
            openSecretBox: t.sidebar.openSecretBox,
            leaderboardTitle: t.sidebar.leaderboardTitle,
            leaderboardEmpty: t.sidebar.leaderboardEmpty,
          }}
        />
      </div>

      {board.composeOpen && (
        <KudoModalContainer t={kudosModalMessages} onClose={board.closeCompose} />
      )}

      {board.toast && (
        <Toast
          message={board.toast}
          dismissLabel={t.card.dismissToast}
          onDismiss={board.dismissToast}
        />
      )}
    </>
  );
}
