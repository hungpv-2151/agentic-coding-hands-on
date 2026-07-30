import type { AwardSlug } from "@/types/awards";

// Stylised award-name graphic per award, keyed by slug. Shared by the homepage
// award grid (`app/(home)/components/awards-section.tsx`) and the awards-page
// detail card (`app/awards/components/award-card-detail.tsx`) — both surfaces
// render the same six rasters at the same intrinsic dimensions, so the table
// lives here rather than being copied into each.
//
// Dimensions are each PNG's true intrinsic size, which is what `next/image`
// compares against the rendered box — a declared ratio that disagrees with the
// raster triggers its aspect-ratio warning. (Figma reports Top Talent as
// 221×35; the exported raster is 222×36, and the raster wins here.) The VN text
// is baked into each image and no EN variant exists, so these stay fixed while
// the surrounding copy comes from the active locale bundle.

export interface AwardNameImage {
  src: string;
  width: number;
  height: number;
}

export const AWARD_NAME_IMAGES: Record<AwardSlug, AwardNameImage> = {
  "top-talent": { src: "/assets/images/award-name-top-talent.png", width: 222, height: 36 },
  "top-project": { src: "/assets/images/award-name-top-project.png", width: 232, height: 35 },
  "top-project-leader": { src: "/assets/images/award-name-top-project-leader.png", width: 232, height: 64 },
  "best-manager": { src: "/assets/images/award-name-best-manager.png", width: 232, height: 30 },
  "signature-2025-creator": { src: "/assets/images/award-name-signature-2025-creator.png", width: 232, height: 54 },
  mvp: { src: "/assets/images/award-name-mvp.png", width: 116, height: 52 },
};

/** Empty placeholder for an unknown slug — callers render nothing for it. */
export const EMPTY_AWARD_NAME_IMAGE: AwardNameImage = { src: "", width: 0, height: 0 };

/** Look up an award's name graphic, falling back to the empty placeholder. */
export function getAwardNameImage(slug: string): AwardNameImage {
  return AWARD_NAME_IMAGES[slug as AwardSlug] ?? EMPTY_AWARD_NAME_IMAGE;
}
