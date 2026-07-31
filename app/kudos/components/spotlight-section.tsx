import { montserrat } from "@/styles/fonts";
import { SPOTLIGHT_NODE_CAP, type SpotlightData } from "@/types/kudos-board";
import { SpotlightCloud, type SpotlightCloudProps } from "./spotlight-cloud";

export interface SpotlightSectionLabels {
  caption: string;
  title: string;
  formatTruncatedNotice: (shownCount: number) => string;
}

const DEFAULT_LABELS: SpotlightSectionLabels = {
  caption: "Sun* Annual Awards 2025",
  title: "SPOTLIGHT BOARD",
  formatTruncatedNotice: (shownCount) =>
    `Đang hiển thị ${shownCount.toLocaleString("vi-VN")} Sunner nhận nhiều Kudos nhất (giới hạn ${SPOTLIGHT_NODE_CAP.toLocaleString("vi-VN")}).`,
};

export interface SpotlightSectionProps extends Pick<SpotlightCloudProps, "searchTerm" | "onNodeClick"> {
  /** The Spotlight query result — nodes, the system-wide total, and whether the node list was capped. */
  data: SpotlightData;
  labels?: Partial<SpotlightSectionLabels>;
  /** Forwarded to `SpotlightCloud` as-is; kept separate so a caller can override cloud-only copy without touching the header. */
  cloudLabels?: SpotlightCloudProps["labels"];
}

/**
 * "SPOTLIGHT BOARD" section: the page header (spec B.6) above the
 * interactive word-cloud canvas (spec B.7, built by `SpotlightCloud`).
 *
 * Mirrors `AwardsHero`'s caption → divider → gold title structure — same
 * three-part header, left-aligned here instead of centered, per Figma node
 * 2940:13476.
 *
 * `data.truncated` (spec: "true when the node list was capped") has no
 * drawn state in the design — silently dropping names would read as a
 * complete board when it isn't, so this renders a visible notice instead of
 * staying quiet about it.
 */
export function SpotlightSection({ data, searchTerm, onNodeClick, labels, cloudLabels }: SpotlightSectionProps) {
  const { caption, title, formatTruncatedNotice } = { ...DEFAULT_LABELS, ...labels };

  return (
    <section className="mx-auto flex w-full max-w-[1152px] flex-col gap-6 px-6 py-10 sm:px-10 lg:px-9">
      {/* mm:2940:13476 (B.6) */}
      <div className={`${montserrat.className} flex flex-col gap-4`}>
        <p className="text-2xl font-bold leading-8 text-white">{caption}</p>
        <div className="h-px w-full bg-divider" />
        <h2 className="text-[32px] font-bold leading-10 tracking-[-0.25px] text-gold sm:text-[44px] sm:leading-[52px] lg:text-[57px] lg:leading-16">
          {title}
        </h2>
      </div>

      {/* mm:2940:14174 (B.7) */}
      <div className="flex flex-col gap-2">
        <SpotlightCloud
          nodes={data.nodes}
          totalKudos={data.totalKudos}
          searchTerm={searchTerm}
          onNodeClick={onNodeClick}
          labels={cloudLabels}
        />
        {data.truncated && (
          <p className={`${montserrat.className} text-sm text-white/60`}>{formatTruncatedNotice(data.nodes.length)}</p>
        )}
      </div>
    </section>
  );
}
