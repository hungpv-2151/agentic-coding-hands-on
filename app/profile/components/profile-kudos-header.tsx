import type { ReactNode } from "react";
import { montserrat } from "@/styles/fonts";

export interface ProfileKudosHeaderProps {
  /** "Sun* Annual Awards 2025" (mm:362:5085). */
  eyebrow: string;
  /** "KUDOS" (mm:362:5088). */
  title: string;
  /**
   * The "Đã nhận (N)" / "Đã gửi (N)" selector — `BoardFilterDropdown`
   * (app/kudos/components/board-filter-dropdown.tsx), supplied by phase 03
   * as children so this file never imports it, mirroring how
   * `board-hero.tsx` takes `SunnerSearch` as children.
   */
  children?: ReactNode;
}

/**
 * "Header Giải thưởng" (Figma `mms_C_Header Giải thưởng`, node 362:5084) —
 * the section heading directly above the profile's own Kudos feed
 * (`mms_D_Post all`, phase 03's `BoardFeedLoader`).
 */
export function ProfileKudosHeader({ eyebrow, title, children }: ProfileKudosHeaderProps) {
  return (
    // mm:362:5084
    <div className={`${montserrat.className} flex w-full max-w-[680px] flex-col gap-4`}>
      {/* mm:362:5085 */}
      <p className="text-xl leading-8 font-bold text-white sm:text-2xl">{eyebrow}</p>
      {/* mm:362:5086 */}
      <div className="h-px w-full bg-divider" />
      {/* mm:362:5087 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* mm:362:5088 */}
        <h2 className="text-[40px] leading-tight font-bold tracking-[-0.25px] text-gold sm:text-[57px] sm:leading-[64px]">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
