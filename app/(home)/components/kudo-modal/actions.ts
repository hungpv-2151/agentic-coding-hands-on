"use server";

import { createClient } from "@/utils/supabase/server";
import {
  KUDO_IMAGE_BUCKET,
  KUDO_LIMITS,
  type KudoHashtag,
  type KudoRecipient,
  type SubmitKudoInput,
  type SubmitKudoResult,
} from "@/types/kudos";
import {
  isKudoValid,
  normalizeHashtagLabels,
  validateKudoInput,
} from "@/utils/kudos/validate-kudo-input";
import { kudoHtmlToText, sanitizeKudoHtml } from "@/utils/kudos/sanitize-kudo-html";
import { searchMentionables, searchRecipients } from "@/utils/kudos/search-profiles";

/**
 * The server boundary for the Viết Kudo modal.
 *
 * Every export here is a public POST endpoint. `proxy.ts` does NOT guard `/`
 * — the homepage is deliberately public — so nothing upstream has checked for a
 * session by the time these run. The auth check inside each action is the only
 * gate there is (test case ID-1), and the Next.js docs are blunt about it:
 * render-time gating is not a security boundary, because requests can be sent
 * without going through the UI.
 */

export async function searchKudoRecipients(term: string): Promise<KudoRecipient[]> {
  return searchRecipients(term);
}

export async function searchKudoMentions(term: string): Promise<KudoRecipient[]> {
  return searchMentionables(term);
}

/** The hashtag catalog for the "+ Hashtag" dropdown, official tags first. */
export async function listKudoHashtags(): Promise<KudoHashtag[]> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("hashtags")
    .select("id, label, is_official")
    .order("is_official", { ascending: false })
    .order("label", { ascending: true });

  if (error) {
    console.error("[kudos] hashtag list failed:", error.message);
    return [];
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    label: row.label,
    isOfficial: row.is_official,
  }));
}

/**
 * Validate and persist a Kudo.
 *
 * Images are already in Storage by the time this runs — they are uploaded
 * straight from the browser to dodge the 1MB Server Action body cap. That means
 * `input.imagePaths` is client-supplied and must be treated as such: every path
 * is checked to exist and to have been uploaded by this caller before it is
 * recorded.
 */
export async function submitKudo(input: SubmitKudoInput): Promise<SubmitKudoResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, errors: { form: "unauthenticated" } };
  }

  // Sanitize FIRST, then validate the result. Validating the raw HTML and
  // sanitizing afterwards would measure length against markup that is about to
  // be stripped, letting an over-long or effectively-empty body through.
  const bodyHtml = sanitizeKudoHtml(input.bodyHtml ?? "");
  const bodyText = kudoHtmlToText(bodyHtml);
  const hashtagLabels = normalizeHashtagLabels(input.hashtagLabels ?? []);
  const imagePaths = (input.imagePaths ?? []).slice(0, KUDO_LIMITS.imagesMax);

  const errors = validateKudoInput({
    recipientId: input.recipientId ?? null,
    title: input.title ?? "",
    bodyText,
    hashtagLabels,
    isAnonymous: Boolean(input.isAnonymous),
    anonymousName: input.anonymousName ?? "",
    imageCount: (input.imagePaths ?? []).length,
  });

  // The recipient is client-supplied; confirm they are a real Sunner rather
  // than trusting an id that merely looks like a uuid.
  if (!errors.recipient && input.recipientId) {
    const { data: recipient } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", input.recipientId)
      .maybeSingle();

    if (!recipient) {
      errors.recipient = "recipientNotFound";
    } else {
      // Compare against the caller's ROSTER id, not their auth id — the two are
      // different values since profiles gained an independent primary key.
      // (The kudos_no_self CHECK constraint is the real guard; this only turns
      // it into a field error instead of a failed submit.)
      const { data: selfProfileId } = await supabase.rpc("current_profile_id");
      if (selfProfileId && recipient.id === selfProfileId) {
        errors.recipient = "recipientIsSelf";
      }
    }
  }

  if (!isKudoValid(errors)) {
    await discardOrphanedImages(imagePaths);
    return { ok: false, errors };
  }

  if (!(await verifyImageOwnership(imagePaths))) {
    return { ok: false, errors: { images: "imagesNotOwned" } };
  }

  const { data: kudoId, error } = await supabase.rpc("submit_kudo", {
    p_recipient_id: input.recipientId,
    p_title: input.title.trim(),
    p_body_html: bodyHtml,
    p_body_text: bodyText,
    p_hashtag_labels: hashtagLabels,
    p_image_paths: imagePaths,
    p_mention_ids: input.mentionIds ?? [],
    p_is_anonymous: Boolean(input.isAnonymous),
    p_anonymous_name: input.anonymousName?.trim() || null,
  });

  if (error || !kudoId) {
    console.error("[kudos] submit_kudo failed:", error?.message);

    // Only reclaim the images when the write DEFINITELY did not happen.
    //
    // `submit_kudo` is one transaction, so a server-side rejection means
    // nothing was committed and the uploads are genuinely orphaned. But a
    // request that never came back is ambiguous — the transaction may well have
    // committed and the response been lost in transit. Deleting on that path
    // would strip the attachments off a Kudo that exists and is about to be
    // read by its recipient.
    //
    // A `code` is only present when PostgREST answered, so its absence is the
    // signal for "we do not know". Between leaking a few megabytes of storage
    // and corrupting a delivered Kudo, the storage is the cheaper mistake.
    if (isDefiniteServerRejection(error)) {
      await discardOrphanedImages(imagePaths);
    } else if (imagePaths.length > 0) {
      console.warn(
        "[kudos] submit outcome unknown; leaving %d uploaded image(s) in place " +
          "rather than risk detaching them from a committed Kudo: %o",
        imagePaths.length,
        imagePaths,
      );
    }

    return { ok: false, errors: { form: "submitFailed" } };
  }

  return { ok: true, kudoId };
}

/**
 * Confirm every path names an object this caller uploaded.
 *
 * Delegated to a `public` SQL function rather than querying `storage.objects`
 * directly: PostgREST exposes only `public` and `graphql_public`, so the storage
 * schema is not reachable through the client library at all.
 */
async function verifyImageOwnership(paths: string[]): Promise<boolean> {
  if (paths.length === 0) return true;

  const supabase = await createClient();

  const { data, error } = await supabase.rpc("verify_kudo_image_paths", {
    p_paths: paths,
  });

  if (error) {
    console.error("[kudos] image ownership check failed:", error.message);
    return false;
  }

  return data === true;
}

/**
 * Did the server answer and refuse, or did we simply never hear back?
 *
 * PostgREST populates `code` on every error it returns (a Postgres SQLSTATE, or
 * its own PGRSTxxx). A transport failure produces an error without one. Only the
 * former proves the transaction did not commit.
 *
 * `null` error with no id also counts: the server replied, just with nothing.
 */
function isDefiniteServerRejection(error: { code?: string } | null): boolean {
  return error === null || Boolean(error.code);
}

/** Best-effort removal; a leftover object is a cost, not a correctness problem. */
async function discardOrphanedImages(paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  try {
    const supabase = await createClient();
    const { error } = await supabase.storage.from(KUDO_IMAGE_BUCKET).remove(paths);
    if (error) console.error("[kudos] orphan cleanup failed:", error.message);
  } catch (err) {
    console.error("[kudos] orphan cleanup threw:", err);
  }
}
