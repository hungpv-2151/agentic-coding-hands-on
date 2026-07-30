import { KUDO_LIMITS, type KudoFieldErrors, type KudoFormValues } from "@/types/kudos";

/**
 * Validation for the Viết Kudo form, shared verbatim by the browser and the
 * Server Action.
 *
 * Running the same function in both places is the point: the client copy exists
 * so the sender sees an error without a roundtrip, and the server copy is the
 * one that actually decides. Neither is allowed to be more permissive than the
 * other, and the CHECK constraints in the database are the third line.
 *
 * Pure — no I/O, no framework imports — so it runs unchanged in a Client
 * Component, in a Server Action, and under Vitest.
 */

/** Messages live here rather than in a locale bundle so the server can answer
 *  without knowing the caller's locale; the modal maps these keys to localized
 *  copy. Keys, not sentences, are the contract. */
export const KUDO_ERROR_KEYS = {
  recipientRequired: "recipientRequired",
  titleRequired: "titleRequired",
  titleTooLong: "titleTooLong",
  bodyRequired: "bodyRequired",
  bodyTooLong: "bodyTooLong",
  hashtagsRequired: "hashtagsRequired",
  hashtagsTooMany: "hashtagsTooMany",
  imagesTooMany: "imagesTooMany",
  anonymousNameTooLong: "anonymousNameTooLong",
} as const;

export type KudoErrorKey = (typeof KUDO_ERROR_KEYS)[keyof typeof KUDO_ERROR_KEYS];

interface ValidateArgs extends Pick<
  KudoFormValues,
  "recipientId" | "title" | "bodyText" | "hashtagLabels" | "isAnonymous" | "anonymousName"
> {
  imageCount: number;
}

/**
 * Returns one error key per failing field. An empty object means valid.
 *
 * Test cases ID-7, ID-11, ID-14 and ID-50…ID-56 all land here.
 */
export function validateKudoInput(values: ValidateArgs): KudoFieldErrors {
  const errors: KudoFieldErrors = {};

  if (!values.recipientId) {
    errors.recipient = KUDO_ERROR_KEYS.recipientRequired;
  }

  const title = values.title.trim();
  if (title.length === 0) {
    errors.title = KUDO_ERROR_KEYS.titleRequired;
  } else if (title.length > KUDO_LIMITS.titleMax) {
    errors.title = KUDO_ERROR_KEYS.titleTooLong;
  }

  // Measured against the plain-text projection, never the HTML. An "empty"
  // Tiptap document serializes to "<p></p>", which is 7 non-blank characters of
  // markup and zero characters of content — checking the HTML would let a blank
  // Kudo through (test ID-11).
  const body = values.bodyText.trim();
  if (body.length === 0) {
    errors.body = KUDO_ERROR_KEYS.bodyRequired;
  } else if (body.length > KUDO_LIMITS.bodyMax) {
    errors.body = KUDO_ERROR_KEYS.bodyTooLong;
  }

  const tags = normalizeHashtagLabels(values.hashtagLabels);
  if (tags.length < KUDO_LIMITS.hashtagsMin) {
    errors.hashtags = KUDO_ERROR_KEYS.hashtagsRequired;
  } else if (tags.length > KUDO_LIMITS.hashtagsMax) {
    errors.hashtags = KUDO_ERROR_KEYS.hashtagsTooMany;
  }

  if (values.imageCount > KUDO_LIMITS.imagesMax) {
    errors.images = KUDO_ERROR_KEYS.imagesTooMany;
  }

  // Only meaningful while anonymous; a stale name on a signed Kudo is ignored
  // rather than rejected, matching the DB's kudos_anon_name_requires_anon rule
  // (the action clears it before insert).
  if (values.isAnonymous && values.anonymousName.trim().length > KUDO_LIMITS.anonymousNameMax) {
    errors.anonymousName = KUDO_ERROR_KEYS.anonymousNameTooLong;
  }

  return errors;
}

/**
 * Trim, drop blanks, and de-duplicate case-insensitively.
 *
 * Mirrors the `slug` generated column on `public.hashtags`
 * (`lower(btrim(label))`), so "TeamWork", "teamwork" and " TeamWork " count as
 * one tag here exactly as they do in the database. Without this, a sender could
 * appear to add five tags and land only one row, or trip the 5-tag ceiling with
 * what looked like four.
 */
export function normalizeHashtagLabels(labels: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const raw of labels) {
    const label = raw.trim();
    if (label.length === 0) continue;

    const slug = label.toLowerCase();
    if (seen.has(slug)) continue;

    seen.add(slug);
    out.push(label);
  }

  return out;
}

/** True when nothing failed. */
export function isKudoValid(errors: KudoFieldErrors): boolean {
  return Object.keys(errors).length === 0;
}

/**
 * Whether an image the sender picked is acceptable, before any upload starts.
 *
 * The bucket enforces the same MIME allowlist and size ceiling server-side, so
 * this is a courtesy that saves a failed round trip — not the security boundary.
 * Covers test cases ID-21…ID-24 and ID-55.
 */
export function isAcceptableKudoImage(file: File): boolean {
  return (
    (KUDO_LIMITS.imageMimeTypes as readonly string[]).includes(file.type) &&
    file.size > 0 &&
    file.size <= KUDO_LIMITS.imageBytesMax
  );
}
