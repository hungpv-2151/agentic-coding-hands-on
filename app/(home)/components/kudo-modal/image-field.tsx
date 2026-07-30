"use client";

import { useRef } from "react";
import Image from "next/image";
import { KudoAddButton } from "./kudo-add-button";
import { IconRemoveTiny } from "./kudo-modal-icons";
import type { KudoImageItem } from "./kudo-modal-types";

const MAX_IMAGES = 5;

interface ImageFieldProps {
  label: string;
  maxCountSuffix: string;
  removeAriaLabel: string;
  images: KudoImageItem[];
  onAdd: (files: FileList) => void;
  onRemove: (imageId: string) => void;
  error?: string;
}

/**
 * "Image" (Figma node 520:9896, mms_F): label + up to 5 thumbnails, each with
 * a red circular remove badge, + a "+ Image" add trigger. The design's
 * static frame documents the max-reached look (all 5 sample slots filled),
 * so the add button hides once `images.length === 5` per the locked
 * decision in clarifications.md (mirrors the image rule for hashtags too).
 */
export function ImageField({ label, maxCountSuffix, removeAriaLabel, images, onAdd, onRemove, error }: ImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const atMax = images.length >= MAX_IMAGES;

  return (
    // mm:I520:11647;520:9896
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      {/* mm:I520:11647;520:9897 */}
      <span className="shrink-0 text-[22px] leading-7 font-bold text-ink lg:w-[74px]">{label}</span>

      <div className="flex flex-1 flex-wrap items-center gap-4">
        {images.map((image) => (
          // mm:I520:11647;662:9197 (mms_F.2_Image, dedup'd for every slot)
          <div key={image.id} className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-[18px]">
            <Image src={image.url} alt={image.alt ?? ""} fill sizes="80px" className="object-cover" />
            <button
              type="button"
              onClick={() => onRemove(image.id)}
              aria-label={`${removeAriaLabel}: ${image.alt ?? image.id}`}
              className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-alert"
            >
              <IconRemoveTiny width={11} height={11} className="text-white" aria-hidden="true" />
            </button>
          </div>
        ))}

        {!atMax && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              multiple
              hidden
              onChange={(event) => {
                if (event.target.files && event.target.files.length > 0) {
                  onAdd(event.target.files);
                }
                event.target.value = "";
              }}
            />
            <KudoAddButton
              label={label}
              maxCountSuffix={maxCountSuffix}
              onClick={() => fileInputRef.current?.click()}
            />
          </>
        )}
      </div>

      {error && <p className="text-sm text-[#CF1322] lg:ml-[90px]">{error}</p>}
    </div>
  );
}
