"use client";

import { useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { montserrat } from "@/styles/fonts";
import type { SpotlightNode } from "@/types/kudos-board";
import { SpotlightTooltip } from "./spotlight-tooltip";
import { CANVAS_HEIGHT, CANVAS_WIDTH, useSpotlightLayout } from "./use-spotlight-layout";
import { useCanvasPanZoom, type PanZoomMode } from "./use-canvas-pan-zoom";

export interface SpotlightCloudLabels {
  loading: string;
  empty: string;
  emptyWithData: string;
  panLabel: string;
  zoomLabel: string;
  toggleAriaLabel: string;
}

const DEFAULT_LABELS: SpotlightCloudLabels = {
  loading: "Đang tải bảng Spotlight…",
  empty: "Chưa có Kudos nào được ghi nhận để hiển thị.",
  emptyWithData: "Hệ thống đã ghi nhận Kudos nhưng chưa có Sunner nào để hiển thị.",
  panLabel: "Kéo để di chuyển",
  zoomLabel: "Kéo lên/xuống để phóng to, thu nhỏ",
  toggleAriaLabel: "Chuyển chế độ di chuyển / phóng to bảng Spotlight",
};

export interface SpotlightCloudProps {
  nodes: SpotlightNode[];
  totalKudos: number;
  searchTerm: string;
  onNodeClick: (kudoId: string) => void;
  labels?: Partial<SpotlightCloudLabels>;
}

// mm:3007:17479 (B.7.2) — the node carries no exportable media asset
// (private Figma fill, no media URL resolvable via MoMorph). The design
// shows one static icon regardless of state, so the toggle is communicated
// by the button's own fill (see `PAN_ZOOM_BUTTON_STYLE` below) rather than
// swapping the icon — inline currentColor SVG per code-rules 2a.
function PanZoomIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2L9 5H11V11H5V9L2 12L5 15V13H11V19H9L12 22L15 19H13V13H19V15L22 12L19 9V11H13V5H15L12 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

const PAN_ZOOM_BUTTON_STYLE: Record<PanZoomMode, string> = {
  pan: "border-bronze bg-[rgba(255,234,158,0.10)] text-gold hover:bg-[rgba(255,234,158,0.20)]",
  zoom: "border-gold bg-gold text-ink hover:bg-gold-bright",
};

/**
 * The "SPOTLIGHT BOARD" word cloud (spec B.7 canvas + B.7.1 total + B.7.2
 * pan/zoom). Recipient names, sized by Kudos received, laid out by
 * d3-cloud — the locked layout choice (clarifications.md). d3-cloud reads
 * canvas text metrics, so it only runs client-side and only after mount;
 * rendering its output during SSR would hydration-mismatch, hence the
 * `words === null` loading state gating every render below (TC d035e3b8).
 */
export function SpotlightCloud({ nodes, totalKudos, searchTerm, onNodeClick, labels }: SpotlightCloudProps) {
  const merged = { ...DEFAULT_LABELS, ...labels };
  const [hovered, setHovered] = useState<{ node: SpotlightNode; x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Placement and gesture handling each live in their own hook — see
  // `use-spotlight-layout.ts` (why d3-cloud cannot run during SSR) and
  // `use-canvas-pan-zoom.ts` (why this is not d3-zoom).
  const words = useSpotlightLayout(nodes);
  const { mode, toggleMode, transform, svgRef, handlers } = useCanvasPanZoom();

  function updateHover(event: ReactMouseEvent, node: SpotlightNode) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHovered({ node, x: event.clientX - rect.left, y: event.clientY - rect.top });
  }

  const hasNodes = nodes.length > 0;
  const displayWords = hasNodes ? words : [];
  const isLoading = hasNodes && words === null;
  const isEmpty = !hasNodes || (words !== null && words.length === 0);
  const normalizedSearch = searchTerm.trim().toLowerCase();

  return (
    <div
      ref={containerRef}
      className="relative aspect-[1157/548] w-full overflow-hidden rounded-[32px] border border-bronze bg-ink lg:rounded-[47px]"
    >
      {/* mm:2940:14173 + 2940:14178 + 2940:14181 — decorative backdrop. The
          referenced Figma bitmaps are private fills with no media URL
          MoMorph could resolve, so this is a token-driven approximation of
          the dark photographic overlay rather than the traced photo. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_0%,rgba(255,234,158,0.10),transparent_60%)]" />

      {/* mm:3007:17482 (B.7.1) */}
      <p className={`${montserrat.className} absolute left-6 top-5 z-10 text-xl font-bold leading-tight text-white sm:text-2xl lg:text-[36px]`}>
        {totalKudos.toLocaleString("vi-VN")} KUDOS
      </p>

      {/* mm:3007:17479 (B.7.2) */}
      <button
        type="button"
        onClick={toggleMode}
        aria-pressed={mode === "zoom"}
        aria-label={merged.toggleAriaLabel}
        title={mode === "pan" ? merged.panLabel : merged.zoomLabel}
        className={`absolute bottom-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 ${PAN_ZOOM_BUTTON_STYLE[mode]}`}
      >
        <PanZoomIcon />
      </button>

      <svg
        viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
        role="img"
        aria-label={merged.toggleAriaLabel}
        className="h-full w-full touch-none select-none"
        ref={svgRef}
        {...handlers}
      >
        <g transform={`translate(${CANVAS_WIDTH / 2 + transform.x} ${CANVAS_HEIGHT / 2 + transform.y}) scale(${transform.k})`}>
          {displayWords?.map((word) => {
            const isMatch = normalizedSearch.length > 0 && word.text.toLowerCase().includes(normalizedSearch);
            const isDimmed = normalizedSearch.length > 0 && !isMatch;
            return (
              <text
                key={word.node.profileId}
                x={word.x ?? 0}
                y={word.y ?? 0}
                transform={word.rotate ? `rotate(${word.rotate} ${word.x ?? 0} ${word.y ?? 0})` : undefined}
                fontSize={word.size}
                fontWeight={700}
                textAnchor="middle"
                tabIndex={0}
                role="button"
                aria-label={word.node.fullName}
                className={`${montserrat.className} cursor-pointer outline-none transition-opacity duration-200 focus-visible:opacity-100`}
                fill={isMatch ? "#FFEA9E" : "rgba(255,255,255,0.85)"}
                opacity={isDimmed ? 0.25 : 1}
                onMouseEnter={(event) => updateHover(event, word.node)}
                onMouseMove={(event) => updateHover(event, word.node)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onNodeClick(word.node.latestKudoId)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onNodeClick(word.node.latestKudoId);
                  }
                }}
              >
                {word.text}
              </text>
            );
          })}
        </g>
      </svg>

      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center text-white/70">{merged.loading}</div>
      )}
      {isEmpty && (
        <div className="absolute inset-0 z-10 flex items-center justify-center px-10 text-center text-white/70">
          {totalKudos > 0 ? merged.emptyWithData : merged.empty}
        </div>
      )}

      {hovered && (
        <SpotlightTooltip name={hovered.node.fullName} receivedAt={hovered.node.latestKudoAt} x={hovered.x} y={hovered.y} />
      )}
    </div>
  );
}
