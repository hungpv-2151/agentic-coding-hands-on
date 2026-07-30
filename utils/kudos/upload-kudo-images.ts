"use client";

import { createClient } from "@/utils/supabase/client";
import { KUDO_IMAGE_BUCKET, type KudoImageDraft } from "@/types/kudos";
import { isAcceptableKudoImage } from "./validate-kudo-input";

/**
 * Upload Kudo attachments straight from the browser to Supabase Storage.
 *
 * Why not through the Server Action: Next.js caps Server Action request bodies
 * at 1MB by default (see `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`
 * → Security → Body size limit). Five photos at the 5MB-per-image ceiling is
 * 25MB, so routing files through the action would fail for all but the smallest
 * uploads, and would pay for the bytes twice — browser → Next server → Supabase.
 *
 * Going direct is safe because the upload is not unauthenticated: the browser
 * client carries the user's session, and the bucket's RLS policy admits only
 * `authenticated` callers. The bucket itself also enforces the MIME allowlist
 * and the 5MB ceiling, so those limits hold whether or not this module checked
 * them first.
 *
 * The Server Action still verifies, for every path it is handed, that the object
 * exists and was uploaded by the caller — see `verifyImageOwnership` in
 * `app/(home)/components/kudo-modal/actions.ts`.
 */

export interface UploadedKudoImage {
  draftId: string;
  path: string;
}

export type UploadKudoImagesResult =
  | { ok: true; images: UploadedKudoImage[] }
  | { ok: false; reason: "invalid-file" | "upload-failed" };

/**
 * Object paths are RANDOM and carry no uploader id.
 *
 * The conventional `${userId}/${file}` layout cannot be used here: the path
 * travels inside every signed URL, so it would expose the sender of an
 * anonymous Kudo and defeat the masking in `public.kudos_feed`. Ownership is
 * tracked by `storage.objects.owner` instead, which Storage fills in from the
 * session automatically.
 */
function randomObjectPath(file: File): string {
  const extension = file.type === "image/png" ? "png" : "jpg";
  return `${crypto.randomUUID()}/${crypto.randomUUID()}.${extension}`;
}

export async function uploadKudoImages(
  drafts: readonly KudoImageDraft[],
): Promise<UploadKudoImagesResult> {
  if (drafts.length === 0) return { ok: true, images: [] };

  if (!drafts.every((draft) => isAcceptableKudoImage(draft.file))) {
    return { ok: false, reason: "invalid-file" };
  }

  const supabase = createClient();
  const uploaded: UploadedKudoImage[] = [];

  try {
    // Sequential rather than parallel: if the third of five fails, everything
    // already uploaded has to come back out, and a partially-settled
    // Promise.all makes that bookkeeping considerably harder to get right.
    for (const draft of drafts) {
      const path = randomObjectPath(draft.file);

      const { error } = await supabase.storage
        .from(KUDO_IMAGE_BUCKET)
        .upload(path, draft.file, {
          contentType: draft.file.type,
          upsert: false,
        });

      if (error) {
        console.error("[kudos] image upload failed:", error.message);
        await removeKudoImages(uploaded.map((image) => image.path));
        return { ok: false, reason: "upload-failed" };
      }

      uploaded.push({ draftId: draft.id, path });
    }
  } catch (err) {
    console.error("[kudos] image upload threw:", err);
    await removeKudoImages(uploaded.map((image) => image.path));
    return { ok: false, reason: "upload-failed" };
  }

  return { ok: true, images: uploaded };
}

/**
 * Best-effort cleanup of orphaned objects.
 *
 * Called when an upload fails midway, and when the submit that these images
 * were staged for does not land. Failure to clean up is logged, never thrown:
 * an orphaned object is a storage-cost problem, and turning it into a user-
 * facing error would replace a small cost with a lost Kudo.
 */
export async function removeKudoImages(paths: readonly string[]): Promise<void> {
  if (paths.length === 0) return;

  try {
    const supabase = createClient();
    const { error } = await supabase.storage
      .from(KUDO_IMAGE_BUCKET)
      .remove([...paths]);

    if (error) {
      console.error("[kudos] orphan cleanup failed:", error.message);
    }
  } catch (err) {
    console.error("[kudos] orphan cleanup threw:", err);
  }
}
