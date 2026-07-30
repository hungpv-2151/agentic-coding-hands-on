import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  AWARD_NAME_IMAGES,
  EMPTY_AWARD_NAME_IMAGE,
  getAwardNameImage,
} from "./award-name-images";
import { AWARD_SLUGS } from "@/types/awards";

// This table was extracted from a duplicate that lived inside
// `app/(home)/components/awards-section.tsx`; both the homepage grid and the
// awards-page detail card now read it, so a wrong entry breaks two surfaces at
// once. The declared width/height are not decoration either: `next/image`
// compares them against the rendered box and warns when the ratio disagrees, so
// they are checked against the real PNG headers rather than trusted.

const PUBLIC_DIR = join(import.meta.dirname, "..", "public");

/** Intrinsic size straight out of the PNG IHDR chunk (bytes 16-23). */
function readPngSize(absolutePath: string): { width: number; height: number } {
  const bytes = readFileSync(absolutePath);
  const signature = bytes.subarray(0, 8).toString("hex");
  expect(signature).toBe("89504e470d0a1a0a"); // guards against a renamed non-PNG
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe("award name image table", () => {
  it("covers exactly the six frozen slugs", () => {
    expect(Object.keys(AWARD_NAME_IMAGES).sort()).toEqual([...AWARD_SLUGS].sort());
  });

  it("maps every slug to its own distinct raster", () => {
    const sources = Object.values(AWARD_NAME_IMAGES).map((image) => image.src);
    expect(new Set(sources).size).toBe(sources.length);
  });

  it.each(AWARD_SLUGS)("%s points at a file that exists under public/", (slug) => {
    const { src } = AWARD_NAME_IMAGES[slug];
    expect(src.startsWith("/assets/images/")).toBe(true);
    expect(existsSync(join(PUBLIC_DIR, src))).toBe(true);
  });

  it.each(AWARD_SLUGS)("%s declares the raster's true intrinsic size", (slug) => {
    const image = AWARD_NAME_IMAGES[slug];
    expect(readPngSize(join(PUBLIC_DIR, image.src))).toEqual({
      width: image.width,
      height: image.height,
    });
  });

  it("returns the empty placeholder for an unknown slug", () => {
    expect(getAwardNameImage("not-an-award")).toBe(EMPTY_AWARD_NAME_IMAGE);
    expect(getAwardNameImage("")).toBe(EMPTY_AWARD_NAME_IMAGE);
  });

  it("keeps the placeholder falsy-src so callers render nothing for it", () => {
    // `award-card-detail.tsx` and the homepage card both branch on `src` being
    // truthy; a placeholder path here would request a 404 image instead.
    expect(EMPTY_AWARD_NAME_IMAGE.src).toBe("");
    expect(EMPTY_AWARD_NAME_IMAGE.width).toBe(0);
  });

  it.each(AWARD_SLUGS)("%s resolves through the getter to its table entry", (slug) => {
    expect(getAwardNameImage(slug)).toBe(AWARD_NAME_IMAGES[slug]);
  });

  it.each(AWARD_SLUGS)("%s fits inside the 336px card thumbnail", (slug) => {
    // The card scales the graphic as a percentage of a 336px box; an entry wider
    // than that would render past 100% and clip against the ring.
    expect(AWARD_NAME_IMAGES[slug].width).toBeLessThanOrEqual(336);
    expect(AWARD_NAME_IMAGES[slug].height).toBeLessThanOrEqual(336);
  });
});
