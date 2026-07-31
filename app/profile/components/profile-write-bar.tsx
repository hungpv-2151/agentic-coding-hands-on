"use client";

import { IconPen } from "@/components/icons";

export interface ProfileWriteBarProps {
  placeholder: string;
  onWriteClick: () => void;
}

/**
 * "Viết Kudo" trigger shown on another Sunner's profile (clarifications.md)
 * — it occupies the exact slot `ProfileStatsCard` fills on the viewer's own
 * profile (`mms_B_Thống kê`, node 362:5073), modelled byte-for-byte on the
 * live board's write bar (`app/kudos/components/board-hero.tsx`, spec
 * `mms_A.1_Button ghi nhận`, node 2940:13449 on screen `MaZUn5xHXZ`).
 *
 * A real `<button>`, not a text field or a compose form — the caller opens
 * the existing "Viết Kudo" modal via `onWriteClick`, optionally pre-filled
 * with this profile as the recipient (`KudoModalContainer`'s
 * `presetRecipient`, per clarifications.md). This file has no idea what
 * that modal looks like, same as `board-hero.tsx`.
 */
export function ProfileWriteBar({ placeholder, onWriteClick }: ProfileWriteBarProps) {
  return (
    // mm:2940:13449 (reference node, screen MaZUn5xHXZ — this page has no
    // write-bar node of its own; the design reuses the board's)
    <button
      type="button"
      onClick={onWriteClick}
      className="flex w-full max-w-[680px] items-center gap-4 rounded-full border border-bronze bg-gold/10 px-4 py-6 text-left text-white transition-colors duration-200 hover:bg-gold/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      <IconPen className="h-6 w-6 shrink-0" />
      <span className="truncate text-base leading-6 font-bold tracking-[0.15px]">{placeholder}</span>
    </button>
  );
}
