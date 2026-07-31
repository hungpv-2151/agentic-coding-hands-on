"use client";

import Image from "next/image";

export interface KudoImageGalleryProps {
  /**
   * Ready-to-render signed URLs (`BoardKudo.imageUrls`) — NOT storage paths.
   * May be empty when the service key that mints them is absent; render
   * nothing rather than a broken thumbnail row.
   */
  imageUrls: string[];
  /** Fired with the clicked thumbnail's index; the parent opens the viewer. */
  onImageOpen: (imageIndex: number) => void;
}

/** Attachment thumbnails must never exceed 5 (spec C.3.6). */
const MAX_THUMBNAILS = 5;

/**
 * "Image đính kèm" row (Figma node `I3127:21871;256:5176`) — up to 5 square
 * thumbnails, left-aligned. Each nests an inner gold-bordered rect inside an
 * outer bronze-bordered rounded square (`I3127:21871;256:5177` /
 * `;513:8436`), so the two border colors both read at their own radius.
 */
export function KudoImageGallery({ imageUrls, onImageOpen }: KudoImageGalleryProps) {
  if (imageUrls.length === 0) return null;

  const thumbnails = imageUrls.slice(0, MAX_THUMBNAILS);

  return (
    // mm:I3127:21871;256:5176
    <div className="flex w-full items-center gap-4">
      {thumbnails.map((url, index) => (
        <button
          key={url}
          type="button"
          onClick={() => onImageOpen(index)}
          aria-label={`Xem ảnh ${index + 1}`}
          // mm:I3127:21871;256:5177
          className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[18px] border border-bronze bg-white p-[1px]"
        >
          {/* mm:I3127:21871;256:5177;513:8436 */}
          <Image
            src={url}
            alt=""
            width={88}
            height={88}
            className="h-full w-full rounded-[4px] border border-gold object-cover"
          />
        </button>
      ))}
    </div>
  );
}
