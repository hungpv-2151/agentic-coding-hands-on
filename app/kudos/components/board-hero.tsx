import Image from "next/image";
import type { ReactNode } from "react";
import { montserrat } from "@/styles/fonts";
import { IconPen } from "@/components/icons";

export interface BoardHeroProps {
  /** Banner heading, e.g. "Hệ thống ghi nhận và cảm ơn" (mm:2940:13439). */
  title: string;
  /** Opens the existing "Viết Kudo" compose modal — this file never builds one. */
  onWriteClick: () => void;
  /** Placeholder text shown inside the write bar (mm:2940:13449). */
  writePlaceholder: string;
  /**
   * Renders next to the write bar — the `SunnerSearch` field, per the plan's
   * integration contract. Passed as children so neither component imports
   * the other; this file has no idea what it's rendering.
   */
  children?: ReactNode;
}

/**
 * `/kudos` banner + write bar (MoMorph screen `MaZUn5xHXZ`, design items `A`
 * node 2940:13437 "KV Kudos" and `A.1` node 2940:13449 "Button ghi nhận").
 *
 * The write bar is a real `<button>`, not a text field: spec A.1's only
 * function is "Click: Mở dialog gửi lời cảm ơn" (TC 0578e8ef / b35d40c1 check
 * only the pill shape, pencil icon and placeholder — never a compose form).
 * The actual "Viết Kudo" dialog already lives at
 * `app/(home)/components/kudo-modal/`; the caller wires `onWriteClick` to it.
 *
 * The "MM_MEDIA_Kudos logo" group (2940:13440) is one Figma asset — a ribbon
 * mark fused with the KUDOS wordmark — so it renders as a single image
 * (`public/assets/icons/kudos-kv-logo.svg`) rather than being rebuilt out of
 * text/vector layers. It is a *different* export from the smaller wordmark
 * already used by `components/kudos-section.tsx` (364×74 vs. this 593×104),
 * not a duplicate — the two screens use different crops of the same mark.
 *
 * Horizontal gutter mirrors `SiteHeader`'s `px-6 sm:px-10 lg:px-36`, which
 * lands on exactly the design's fixed `padding: 0 144px` at desktop width.
 */
export function BoardHero({ title, onWriteClick, writePlaceholder, children }: BoardHeroProps) {
  return (
    <section
      className={`${montserrat.className} flex flex-col gap-10 px-6 py-10 sm:px-10 sm:py-14 lg:gap-16 lg:px-36 lg:py-16`}
    >
      {/* mm:2940:13437 (A_KV Kudos) — readonly banner, TC 40d4ba26 */}
      <div className="flex flex-col gap-2">
        {/* mm:2940:13439 */}
        <h1 className="text-[28px] font-bold leading-tight text-gold sm:text-[32px] lg:text-[36px] lg:leading-[44px]">
          {title}
        </h1>
        {/* mm:2940:13440 (MM_MEDIA_Kudos logo) */}
        <Image
          src="/assets/icons/kudos-kv-logo.svg"
          alt=""
          width={593}
          height={104}
          className="h-auto w-[260px] sm:w-[420px] lg:w-[593px]"
        />
      </div>

      {/* mm:2940:13448 (Button chuc nang row) */}
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
        {/* mm:2940:13449 (A.1_Button ghi nhận) */}
        <button
          type="button"
          onClick={onWriteClick}
          className="flex flex-1 items-center gap-4 rounded-full border border-bronze bg-gold/10 px-4 py-6 text-left text-white transition-colors duration-200 hover:bg-gold/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <IconPen className="h-6 w-6 shrink-0" />
          <span className="truncate text-base leading-6 font-bold tracking-[0.15px]">{writePlaceholder}</span>
        </button>

        {children}
      </div>
    </section>
  );
}
