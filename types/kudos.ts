/**
 * Domain types for the "Viết Kudo" modal (MoMorph screen `ihQ26W78P2`).
 *
 * This module is the contract both tracks agree on: the presentational modal
 * takes these shapes as props, and the Server Action accepts and returns them.
 */

/** A Sunner who can receive a Kudo or be @-mentioned in one. */
export interface KudoRecipient {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  department: string | null;
}

/** A tag from the catalog, or one the sender just invented. */
export interface KudoHashtag {
  id: string;
  label: string;
  isOfficial: boolean;
}

/**
 * An image the sender picked but has not committed yet. `previewUrl` is an
 * object URL — whoever creates it owns revoking it (see the modal container).
 */
export interface KudoImageDraft {
  id: string;
  previewUrl: string;
  file: File;
}

/** Everything the form holds while the sender is filling it in. */
export interface KudoFormValues {
  recipientId: string | null;
  /** "Danh hiệu" — present in the design, absent from the MoMorph specs. */
  title: string;
  bodyHtml: string;
  bodyText: string;
  hashtagLabels: string[];
  mentionIds: string[];
  isAnonymous: boolean;
  anonymousName: string;
}

/** Which field failed, keyed the way the modal renders inline errors. */
export type KudoFieldKey =
  | "recipient"
  | "title"
  | "body"
  | "hashtags"
  | "images"
  | "anonymousName"
  /** Not a field — a failure that belongs to the form as a whole. */
  | "form";

export type KudoFieldErrors = Partial<Record<KudoFieldKey, string>>;

/**
 * What the Server Action accepts.
 *
 * Note `imagePaths`, not files: images are uploaded straight from the browser
 * to Supabase Storage before submit. Next.js caps Server Action request bodies
 * at 1MB by default, so five 5MB photos could never travel through the action
 * itself. See `utils/kudos/upload-kudo-images.ts`.
 *
 * `senderId` is deliberately absent — the action derives it from the session.
 * A client-supplied sender is exactly the forgery the RLS policy exists to stop.
 */
export interface SubmitKudoInput {
  recipientId: string;
  title: string;
  bodyHtml: string;
  bodyText: string;
  hashtagLabels: string[];
  imagePaths: string[];
  mentionIds: string[];
  isAnonymous: boolean;
  anonymousName: string | null;
}

export type SubmitKudoResult =
  | { ok: true; kudoId: string }
  | { ok: false; errors: KudoFieldErrors };

/**
 * Limits shared by client validation, server validation, and the database.
 *
 * These mirror the CHECK constraints in
 * `supabase/migrations/*_create_kudos_hashtags_images.sql` and the bucket's
 * `file_size_limit` / `allowed_mime_types`. Change one, change all three —
 * `utils/kudos/validate-kudo-input.test.ts` pins the values so a silent drift
 * fails the suite.
 */
export const KUDO_LIMITS = {
  titleMax: 100,
  bodyMax: 5000,
  hashtagsMin: 1,
  hashtagsMax: 5,
  imagesMax: 5,
  anonymousNameMax: 50,
  imageBytesMax: 5 * 1024 * 1024,
  imageMimeTypes: ["image/jpeg", "image/png"] as const,
} as const;

/** The bucket Kudo attachments live in. Private — reads are signed. */
export const KUDO_IMAGE_BUCKET = "kudo-images";
