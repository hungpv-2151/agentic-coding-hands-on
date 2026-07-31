"use client";

import type { SVGProps } from "react";
import type { BoardKudo } from "@/types/kudos-board";
import { KudoPostPerson } from "./kudo-post-person";
import { KudoImageGallery } from "./kudo-image-gallery";

export interface KudoPostCardProps {
  kudo: BoardKudo;
  onHeartToggle: (kudoId: string) => void;
  onCopyLink: (kudoId: string) => void;
  onHashtagClick: (hashtag: string) => void;
  onImageOpen: (kudoId: string, imageIndex: number) => void;
  /** False for the Kudo's own sender and signed-out visitors (spec C.4.1,
   * TC 63645b03). The server enforces both regardless; this only drives the
   * disabled state. */
  canHeart: boolean;
  /** Spec B.3.2 hoa-thị tooltip copy, forwarded to both person slots. */
  hoaThiTooltip: string;
}

// Standard "favorite" glyph (Material Symbols, Apache-2.0) — matches the
// mono-icon style already used across icons.tsx.
function IconHeart({ filled, ...props }: SVGProps<SVGSVGElement> & { filled: boolean }) {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={filled ? "#D4271D" : "none"}
        stroke={filled ? "#D4271D" : "currentColor"}
        strokeWidth="1.5"
      />
    </svg>
  );
}

// Standard "link" glyph (Material Symbols, Apache-2.0).
function IconLink(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"
        fill="currentColor"
      />
    </svg>
  );
}

// Standard "send" glyph (Material Symbols, Apache-2.0) — the sender→recipient
// arrow between the two person blocks (spec C.3.2, non-interactive).
function IconSend(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" {...props}>
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor" />
    </svg>
  );
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Spec C.3.4: `HH:mm - MM/DD/YYYY`, read-only. Falls back to the raw ISO
 * string if `createdAt` cannot be parsed rather than showing "Invalid Date". */
function formatKudoTimestamp(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return createdAt;

  return `${pad(date.getHours())}:${pad(date.getMinutes())} - ${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

/**
 * "C.3_KUDO Post" (Figma component `256:5231`) — one card in the ALL KUDOS
 * feed: sender → sent arrow → recipient, timestamp, title, clamped body,
 * image gallery, hashtags, heart count and Copy Link. The edit pencil visible
 * in the design (`MM_MEDIA_Pen`) is intentionally omitted — its screen
 * (`419VXmMy6I`) is out of scope for this plan.
 */
export function KudoPostCard({
  kudo,
  onHeartToggle,
  onCopyLink,
  onHashtagClick,
  onImageOpen,
  canHeart,
  hoaThiTooltip,
}: KudoPostCardProps) {
  return (
    // mm:3127:21871
    <article className="flex w-full flex-col gap-4 rounded-3xl bg-[#FFF8E1] px-10 pt-10 pb-4">
      {/* mm:I3127:21871;256:4857 */}
      <div className="flex w-full items-start justify-between gap-6">
        <KudoPostPerson
          person={kudo.sender}
          anonymousName={kudo.anonymousName}
          hoaThiTooltip={hoaThiTooltip}
        />
        {/* mm:I3127:21871;256:5161 */}
        <div className="flex h-full w-8 shrink-0 items-center justify-center">
          <IconSend className="text-[#999999]" />
        </div>
        <KudoPostPerson person={kudo.recipient} hoaThiTooltip={hoaThiTooltip} />
      </div>

      {/* mm:I3127:21871;256:5192 */}
      <div className="h-px w-full bg-gold" />

      {/* mm:I3127:21871;256:5645 */}
      <div className="flex w-full flex-col gap-4">
        {/* mm:I3127:21871;256:5229 */}
        <p className="text-base font-bold leading-6 tracking-[0.5px] text-[#999999]">
          {formatKudoTimestamp(kudo.createdAt)}
        </p>
        {/* mm:I3127:21871;2234:33038 */}
        <p className="w-full text-center text-base font-bold leading-6 tracking-[0.5px] text-ink">
          {kudo.title}
        </p>
        {/* mm:I3127:21871;662:11382 */}
        <div className="w-full rounded-xl border border-gold bg-gold/40 px-6 py-4">
          {/* mm:I3127:21871;256:5155 — bodyHtml is sanitized on the write path
              by `utils/kudos/sanitize-kudo-html.ts`; safe to inject here. */}
          <div
            className="line-clamp-5 text-justify text-xl font-bold leading-8 text-ink"
            dangerouslySetInnerHTML={{ __html: kudo.bodyHtml }}
          />
        </div>
        {/* mm:I3127:21871;256:5176 */}
        <KudoImageGallery
          imageUrls={kudo.imageUrls}
          onImageOpen={(index) => onImageOpen(kudo.id, index)}
        />
        {/* mm:I3127:21871;256:5158 */}
        {kudo.hashtagLabels.length > 0 && (
          <div className="w-full overflow-hidden text-ellipsis whitespace-nowrap">
            {kudo.hashtagLabels.map((tag, index) => (
              <button
                // A Kudo's hashtags are usually distinct, but the design's own
                // sample content repeats tags, so index is folded into the key.
                key={`${tag}-${index}`}
                type="button"
                onClick={() => onHashtagClick(tag)}
                className="mr-2 inline text-base font-bold leading-6 tracking-[0.5px] text-alert"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* mm:I3127:21871;256:7496 */}
      <div className="h-px w-full bg-gold" />

      {/* mm:I3127:21871;256:5194 */}
      <div className="flex w-full items-center justify-between">
        {/* mm:I3127:21871;256:5175 */}
        <button
          type="button"
          disabled={!canHeart}
          onClick={() => onHeartToggle(kudo.id)}
          aria-pressed={kudo.heartedByMe}
          className="flex items-center gap-1 text-2xl font-bold leading-8 text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          {kudo.heartCount.toLocaleString("vi-VN")}
          <IconHeart filled={kudo.heartedByMe} className={kudo.heartedByMe ? "" : "text-[#999999]"} />
        </button>
        {/* mm:I3127:21871;256:5216 — "Copy Link" is the literal Figma design
            content (spec C.4.2 keeps it in English even in the Vietnamese
            UI, like the "KUDOS" wordmark), not a fabricated label. */}
        <button
          type="button"
          onClick={() => onCopyLink(kudo.id)}
          className="flex items-center gap-1 rounded p-4 text-base font-bold leading-6 tracking-[0.15px] text-ink"
        >
          Copy Link
          <IconLink />
        </button>
      </div>
    </article>
  );
}
