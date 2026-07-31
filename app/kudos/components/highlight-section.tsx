import { montserrat } from "@/styles/fonts";
import { BoardFilterDropdown } from "./board-filter-dropdown";
import { HighlightCarousel } from "./highlight-carousel";
import type { FilterOption, HighlightKudo } from "@/types/kudos-board";

export interface HighlightSectionProps {
  subtitle?: string;
  title?: string;
  hashtagLabel?: string;
  departmentLabel?: string;
  hashtagOptions: FilterOption[];
  departmentOptions: FilterOption[];
  hashtagValue: string | null;
  departmentValue: string | null;
  onHashtagFilterChange: (value: string | null) => void;
  onDepartmentFilterChange: (value: string | null) => void;
  items: HighlightKudo[];
  onHashtagClick: (label: string) => void;
  onToggleHeart?: (kudoId: string) => void;
  onCopyLink?: (kudoId: string) => void;
}

/**
 * "HIGHLIGHT KUDOS" section (Figma B_Highlight, mm:2940:13451): title row
 * with the two single-select filters (mm:B.1) above the carousel (mm:B.2/B.5).
 */
export function HighlightSection({
  subtitle = "Sun* Annual Awards 2025",
  title = "HIGHLIGHT KUDOS",
  hashtagLabel = "Hashtag",
  departmentLabel = "Phòng ban",
  hashtagOptions,
  departmentOptions,
  hashtagValue,
  departmentValue,
  onHashtagFilterChange,
  onDepartmentFilterChange,
  items,
  onHashtagClick,
  onToggleHeart,
  onCopyLink,
}: HighlightSectionProps) {
  return (
    // mm:2940:13451 (B_Highlight)
    <section className={`${montserrat.className} flex w-full flex-col gap-10`}>
      {/* mm:2940:13452 (B.1_header) */}
      <div className="flex w-full flex-col gap-4 px-6 sm:px-10 lg:px-9">
        <p className="text-2xl leading-8 font-bold text-white">{subtitle}</p>
        <div className="h-px w-full bg-divider" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* mm:2940:13457 */}
          <h2 className="text-[57px] leading-[64px] font-bold tracking-[-0.25px] text-gold">{title}</h2>

          {/* mm:2940:13458 (Buttons) */}
          <div className="flex items-center gap-2">
            {/* mm:B.1.1 */}
            <BoardFilterDropdown label={hashtagLabel} options={hashtagOptions} value={hashtagValue} onChange={onHashtagFilterChange} />
            {/* mm:B.1.2 */}
            <BoardFilterDropdown
              label={departmentLabel}
              options={departmentOptions}
              value={departmentValue}
              onChange={onDepartmentFilterChange}
            />
          </div>
        </div>
      </div>

      <HighlightCarousel items={items} onHashtagClick={onHashtagClick} onToggleHeart={onToggleHeart} onCopyLink={onCopyLink} />
    </section>
  );
}
