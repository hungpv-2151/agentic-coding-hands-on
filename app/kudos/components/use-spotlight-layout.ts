"use client";

import { useEffect, useMemo, useState } from "react";
import d3Cloud from "d3-cloud";
import type { SpotlightNode } from "@/types/kudos-board";

/**
 * The d3-cloud layout pass for the SPOTLIGHT canvas.
 *
 * Extracted from `spotlight-cloud.tsx` so that file stays about rendering and this
 * one about placement — and so the component lands under the 200-line house limit.
 *
 * d3-cloud measures text against a real canvas, so it CANNOT run during SSR:
 * there is no canvas, and its output is non-deterministic anyway, so a server-
 * rendered layout would hydration-mismatch. `words === null` is therefore the
 * loading state, not merely an initial value (MoMorph test case d035e3b8 requires
 * loading / empty / interactive to be distinguishable).
 */

// Figma node 2940:14174 (B.7) content box, minus its 1px border.
export const CANVAS_WIDTH = 1157;
export const CANVAS_HEIGHT = 548;

const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 52;

/**
 * d3-cloud's `Word` interface is all-optional, so any shape satisfies it
 * structurally — no need to import its ambient type just to hang `node` off it.
 */
export interface CloudWordDatum {
  text: string;
  size: number;
  node: SpotlightNode;
  x?: number;
  y?: number;
  rotate?: number;
}

/**
 * Map a Kudos count onto a font size.
 *
 * `sqrt` rather than linear: the eye reads a word's AREA, which grows with the
 * square of its height, so a linear map makes a Sunner with twice the Kudos look
 * four times as celebrated.
 */
function scaleFontSize(value: number, min: number, max: number): number {
  if (max === min) return (MIN_FONT_SIZE + MAX_FONT_SIZE) / 2;
  const t = Math.sqrt((value - min) / (max - min));
  return MIN_FONT_SIZE + t * (MAX_FONT_SIZE - MIN_FONT_SIZE);
}

/** `null` while the layout is still running; `[]` once it finished with nothing. */
export function useSpotlightLayout(nodes: SpotlightNode[]): CloudWordDatum[] | null {
  const [words, setWords] = useState<CloudWordDatum[] | null>(null);

  // `nodes` is a fresh array on every server render, so depending on it directly
  // would restart the layout on every refresh — visibly, since the cloud would
  // flash back to its loading state. This key changes only when the data does.
  const nodesKey = useMemo(
    () => nodes.map((n) => `${n.profileId}:${n.kudosReceived}`).join("|"),
    [nodes],
  );

  useEffect(() => {
    // Nothing to lay out. The caller derives its empty state from `nodes` directly,
    // so there is no state to set here.
    if (nodes.length === 0) return;

    let cancelled = false;

    const counts = nodes.map((n) => n.kudosReceived);
    const min = Math.min(...counts);
    const max = Math.max(...counts);

    const layout = d3Cloud<CloudWordDatum>()
      .size([CANVAS_WIDTH, CANVAS_HEIGHT])
      .words(
        nodes.map((node) => ({
          text: node.fullName,
          size: scaleFontSize(node.kudosReceived, min, max),
          node,
        })),
      )
      .padding(4)
      .rotate(0)
      .font("Montserrat")
      .fontWeight(700)
      .fontSize((d) => d.size)
      .on("end", (placed) => {
        // The layout is asynchronous, so a filter change can land mid-run. Without
        // this guard the stale pass would overwrite the new one's result.
        if (!cancelled) setWords(placed);
      });

    layout.start();

    return () => {
      cancelled = true;
      layout.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nodesKey is the stable identity of `nodes`
  }, [nodesKey]);

  return words;
}
