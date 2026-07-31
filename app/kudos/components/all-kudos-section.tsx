"use client";

import type { BoardKudo } from "@/types/kudos-board";
import { KudoPostCard } from "./kudo-post-card";

export interface AllKudosSectionProps {
  /**
   * "Sun* Annual Awards 2025" — spec C.1. Omit, with `title`, to render the card
   * list with NO header: the profile page heads its own KUDOS section with
   * `ProfileKudosHeader` (which also carries the direction dropdown), so a second
   * header here would be a duplicate. Passing empty strings instead would emit an
   * empty `<h2>` and a stray divider.
   */
  eyebrow?: string;
  /** "ALL KUDOS" — spec C.1. */
  title?: string;
  kudos: BoardKudo[];
  /** "Hiện tại chưa có Kudos nào." (TC 926d92a5). */
  emptyLabel: string;
  /** Spec B.3.2 hoa-thị tooltip copy, forwarded to every card. */
  hoaThiTooltip: string;
  onHeartToggle: (kudoId: string) => void;
  onCopyLink: (kudoId: string) => void;
  onHashtagClick: (hashtag: string) => void;
  onImageOpen: (kudoId: string, imageIndex: number) => void;
}

/**
 * "ALL KUDOS" feed (Figma nodes `2940:14221` header + `2940:13482` list) —
 * the section header plus the vertical stack of `KudoPostCard`s. Paging
 * (infinite scroll, phase 07) and heart/copy behaviour (phase 08) are wired
 * by the caller; this component only renders what it is given.
 */
export function AllKudosSection({
  eyebrow,
  title,
  kudos,
  emptyLabel,
  hoaThiTooltip,
  onHeartToggle,
  onCopyLink,
  onHashtagClick,
  onImageOpen,
}: AllKudosSectionProps) {
  return (
    <section className="flex w-full flex-col gap-4">
      {/* mm:2940:14221 — absent on the profile page, which heads its own section. */}
      {(eyebrow || title) && (
        <header className="flex w-full flex-col gap-4">
          {/* mm:2940:14222 */}
          <p className="text-2xl font-bold leading-8 text-white">{eyebrow}</p>
          {/* mm:2940:14223 */}
          <div className="h-px w-full bg-divider" />
          {/* mm:2940:14224 */}
          <h2 className="text-[57px] font-bold leading-[64px] tracking-[-0.25px] text-gold">{title}</h2>
        </header>
      )}

      {/* mm:2940:13482 */}
      <div className="flex w-full flex-col gap-6">
        {kudos.length === 0 ? (
          <p className="text-base leading-6 text-white">{emptyLabel}</p>
        ) : (
          kudos.map((kudo) => (
            <KudoPostCard
              key={kudo.id}
              kudo={kudo}
              canHeart={kudo.canHeart}
              hoaThiTooltip={hoaThiTooltip}
              onHeartToggle={onHeartToggle}
              onCopyLink={onCopyLink}
              onHashtagClick={onHashtagClick}
              onImageOpen={onImageOpen}
            />
          ))
        )}
      </div>
    </section>
  );
}
