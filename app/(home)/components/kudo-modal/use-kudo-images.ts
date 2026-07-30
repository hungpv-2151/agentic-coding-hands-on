"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KUDO_LIMITS, type KudoImageDraft } from "@/types/kudos";
import { isAcceptableKudoImage } from "@/utils/kudos/validate-kudo-input";

/**
 * The picked-but-not-yet-uploaded image list, and the object URLs behind its
 * thumbnails.
 *
 * Split out of the container for one reason: object URLs are a manual-lifetime
 * resource. Every `createObjectURL` pins its blob in memory until a matching
 * `revokeObjectURL`, so a sender who adds and removes five photos a few times
 * over would leak every one of them for as long as the tab lives. Keeping the
 * create/revoke pair in a single hook is what makes it hard to get wrong.
 *
 * Enforces the 5-image ceiling (test cases ID-19, ID-20, ID-38, ID-40) and
 * rejects unsupported types before they are ever previewed (ID-23, ID-24, ID-55).
 */
export function useKudoImages() {
  const [images, setImages] = useState<KudoImageDraft[]>([]);

  // Read on unmount only. State cannot be read from a cleanup that runs once,
  // so the current list is mirrored here.
  const latest = useRef<KudoImageDraft[]>([]);
  useEffect(() => {
    latest.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      latest.current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
    };
  }, []);

  /** Returns true when at least one file was rejected, so the caller can explain why. */
  const addImages = useCallback((files: FileList): boolean => {
    const picked = Array.from(files);
    const acceptable = picked.filter(isAcceptableKudoImage);
    const rejected = acceptable.length < picked.length;

    setImages((current) => {
      const room = KUDO_LIMITS.imagesMax - current.length;
      if (room <= 0) return current;

      const added = acceptable.slice(0, room).map((file) => ({
        id: crypto.randomUUID(),
        previewUrl: URL.createObjectURL(file),
        file,
      }));

      return [...current, ...added];
    });

    return rejected;
  }, []);

  const removeImage = useCallback((id: string) => {
    setImages((current) => {
      const target = current.find((image) => image.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return current.filter((image) => image.id !== id);
    });
  }, []);

  /** After a successful submit: the previews are done with. */
  const clearImages = useCallback(() => {
    setImages((current) => {
      current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
      return [];
    });
  }, []);

  return { images, addImages, removeImage, clearImages };
}
