"use client";

import type { ComponentProps } from "react";
import type { KudosBoardMessages, ProfileMessages } from "@/types/i18n";
import type { BoardKudo } from "@/types/kudos-board";
import type { ProfileKudosDirection, ProfileView } from "@/types/profile";
import type { KudoRecipient } from "@/types/kudos";
import { Toast } from "@/components/toast";
import { KudoModalContainer } from "@/app/(home)/components/kudo-modal/kudo-modal-container";
import { BoardFilterDropdown } from "@/app/kudos/components/board-filter-dropdown";
import { BoardFeedLoader } from "@/app/kudos/components/board-feed-loader";
import { AllKudosSection } from "@/app/kudos/components/all-kudos-section";
import { ProfileHero } from "./components/profile-hero";
import { ProfileBadgeRow } from "./components/profile-badge-row";
import { ProfileStatsCard } from "./components/profile-stats-card";
import { ProfileWriteBar } from "./components/profile-write-bar";
import { ProfileKudosHeader } from "./components/profile-kudos-header";
import { directionLabel, directionOptions } from "./profile-directions";
import { useProfileInteractions } from "./use-profile-interactions";

/**
 * The profile page's interactive shell — layout and wiring only.
 *
 * `app/profile/page.tsx` stays a Server Component and does every read; every
 * behaviour lives in `use-profile-interactions.ts`. What is left here is the
 * arrangement of four blocks and the ONE branch that distinguishes the route's two
 * faces — the same division `app/kudos/kudos-board.tsx` makes.
 *
 * THAT BRANCH IS `stats === null`, and it appears exactly once (see `identityBlock`
 * below). Nothing else in this file asks whose profile this is. An `isSelf` boolean
 * threaded into five components is how the badge heading, the dropdown options and
 * the stats slot end up disagreeing about it; deriving all three from one piece of
 * data means they cannot.
 */

interface ProfileScreenProps {
  t: ProfileMessages;
  /** Card copy comes from the board's bundle — the cards ARE the board's. */
  card: KudosBoardMessages["card"];
  view: ProfileView;
  initialFeed: BoardKudo[];
  initialCursor: string | null;
  kudosModalMessages: ComponentProps<typeof KudoModalContainer>["t"];
}

export function ProfileScreen({
  t,
  card,
  view,
  initialFeed,
  initialCursor,
  kudosModalMessages,
}: ProfileScreenProps) {
  const profile = useProfileInteractions({
    profileId: view.header.profileId,
    cardMessages: card,
    initialFeed,
    initialCursor,
  });

  const isSelf = view.stats !== null;
  const displayName = view.header.fullName ?? "";

  /**
   * The stats-card slot, which is the write bar on someone else's profile.
   *
   * A replacement rather than an addition: every label on the card is second-person
   * ("Số Kudos **bạn** nhận được"), so it is not merely private but meaningless above
   * another person's name.
   */
  const identityBlock =
    view.stats !== null ? (
      <ProfileStatsCard
        stats={view.stats}
        labels={t.stats}
        secretBoxEnabled={false}
        onOpenSecretBox={() => undefined}
      />
    ) : (
      <ProfileWriteBar
        placeholder={t.writeBar.placeholder.replace("{name}", displayName)}
        onWriteClick={profile.openCompose}
      />
    );

  return (
    <>
      <ProfileHero
        fullName={view.header.fullName}
        department={view.header.department}
        avatarUrl={view.header.avatarUrl}
        heroTier={view.header.heroTier}
        hoaThi={view.header.hoaThi}
      />

      <div className="mx-auto flex w-full max-w-[1224px] flex-col items-center gap-10 px-6 pb-30 sm:px-10 lg:px-9">
        <ProfileBadgeRow
          // The design writes the first-person "Bộ sưu tập icon của tôi", which would
          // be wrong above someone else's badges.
          heading={isSelf ? t.badges.headingOwn : t.badges.headingOther}
          badges={view.badges}
        />

        {identityBlock}

        <ProfileKudosHeader eyebrow={t.eyebrow} title={t.kudosTitle}>
          {/* The trigger shows the ACTIVE direction, as the design does ("Đã gửi (5)")
              — `BoardFilterDropdown`'s label is a plain string, so no new component is
              needed. With one option it renders a single-row list, which is the honest
              shape of "Received is all there is". */}
          <BoardFilterDropdown
            label={directionLabel(t, view, profile.direction)}
            options={directionOptions(t, view)}
            value={profile.direction}
            onChange={(value) => {
              // `null` means "the active option was clicked again". On a two-way switch
              // that is a no-op, not a clear — there is no unfiltered state to fall back
              // to, and blanking the feed would be a strange answer to re-picking the
              // list you are already reading.
              if (value) void profile.changeDirection(value as ProfileKudosDirection);
            }}
          />
        </ProfileKudosHeader>

        <div className="flex w-full min-w-0 flex-col gap-6">
          <BoardFeedLoader
            /**
             * Keyed on the direction so switching DISCARDS the pages appended by
             * infinite scroll — they belong to the other list. Without this, "Đã gửi"
             * would open with the Received cards still stacked below page 1.
             */
            key={profile.direction}
            initialItems={profile.applyHearts(profile.feed.items)}
            initialCursor={profile.feed.nextCursor}
            loadPage={profile.loadPage}
            heartOverrides={profile.heartOverrides}
            loadingLabel={t.feed.loadingMore}
            endLabel={t.feed.endOfFeed}
            renderFeed={(kudos) => (
              <AllKudosSection
                // No eyebrow/title: `ProfileKudosHeader` above IS this section's
                // header, and it carries the direction dropdown besides.
                kudos={kudos}
                // Per-direction, because "no Kudos yet" and "you have not sent any"
                // are different facts about different people.
                emptyLabel={
                  profile.direction === "sent" ? t.feed.emptySent : t.feed.emptyReceived
                }
                hoaThiTooltip={card.hoaThiTooltip}
                onHeartToggle={profile.handleHeart}
                onCopyLink={profile.handleCopyLink}
                onHashtagClick={profile.handleHashtagClick}
                onImageOpen={(kudoId) => profile.openKudoDetail(kudoId)}
              />
            )}
          />
        </div>
      </div>

      {profile.composeOpen && (
        <KudoModalContainer
          t={kudosModalMessages}
          onClose={profile.closeCompose}
          // You clicked "thank this person", so being asked who you meant would be a
          // step backwards. The field stays editable.
          presetRecipient={toRecipient(view)}
        />
      )}

      {profile.toast && (
        <Toast
          message={profile.toast}
          dismissLabel={card.dismissToast}
          onDismiss={profile.dismissToast}
        />
      )}
    </>
  );
}

/**
 * The viewed Sunner as the compose modal's recipient.
 *
 * `KudoRecipient.fullName` is non-nullable while `ProfileHeader.fullName` is not — a
 * roster row can exist before its owner ever signs in. Falling back to the empty
 * string keeps the chip renderable; the id is what the submission actually uses.
 */
function toRecipient(view: ProfileView): KudoRecipient {
  return {
    id: view.header.profileId,
    fullName: view.header.fullName ?? "",
    avatarUrl: view.header.avatarUrl,
    department: view.header.department,
  };
}
