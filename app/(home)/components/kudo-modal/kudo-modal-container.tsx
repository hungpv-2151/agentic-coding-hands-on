"use client";

import { useCallback, useEffect, useState } from "react";
import type { KudosMessages } from "@/types/i18n";
import { KUDO_LIMITS, type KudoRecipient } from "@/types/kudos";
import { isKudoValid, validateKudoInput } from "@/utils/kudos/validate-kudo-input";
import { removeKudoImages, uploadKudoImages } from "@/utils/kudos/upload-kudo-images";
import { useKudoEditor } from "@/components/rich-text-editor/use-kudo-editor";
import { KudoEditorContent } from "@/components/rich-text-editor/kudo-editor-content";
import { KudoModal } from "./kudo-modal";
import type { KudoHashtagOption, KudoModalErrors } from "./kudo-modal-types";
import { listKudoHashtags, searchKudoMentions, searchKudoRecipients, submitKudo } from "./actions";
import { useKudoImages } from "./use-kudo-images";

interface KudoModalContainerProps {
  t: KudosMessages;
  onClose: () => void;
  onSubmitted?: (kudoId: string) => void;
  communityGuidelinesHref?: string;
  /**
   * Open with this Sunner already chosen as the recipient.
   *
   * For the write bar on another Sunner's profile page: you clicked "thank this
   * person", so being asked who you meant would be a step backwards. Optional and
   * defaulting to `null`, which is exactly the state the recipient field started in
   * before — so the homepage FAB and the `/kudos` compose flow are unchanged.
   *
   * NOT a lock. The recipient field stays fully editable, because the honest reading
   * of a pre-filled form is "we guessed, correct us" rather than "you may only
   * thank this person".
   */
  presetRecipient?: KudoRecipient | null;
}

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Stateful wrapper around the presentational `KudoModal`.
 *
 * Everything that talks to the server or holds form state lives here so the
 * modal itself stays a pure function of its props — which is what makes it
 * testable without mocking Supabase.
 */
export function KudoModalContainer({
  t,
  onClose,
  onSubmitted,
  communityGuidelinesHref,
  presetRecipient = null,
}: KudoModalContainerProps) {
  // Seeded as INITIAL state, not synced by an effect. The modal is mounted fresh
  // each time it opens (every call site renders it conditionally), so a later change
  // to `presetRecipient` on a mounted modal would mean the recipient changing under
  // someone mid-sentence — and an effect that overwrote their correction would be
  // worse than not honouring the prop at all.
  const [recipientQuery, setRecipientQuery] = useState(presetRecipient?.fullName ?? "");
  const [recipientOptions, setRecipientOptions] = useState<KudoRecipient[]>([]);
  const [recipient, setRecipient] = useState<KudoRecipient | null>(presetRecipient);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState({ html: "", text: "", mentionIds: [] as string[] });

  const [catalog, setCatalog] = useState<KudoHashtagOption[]>([]);
  const [hashtags, setHashtags] = useState<KudoHashtagOption[]>([]);

  const { images, addImages, removeImage, clearImages } = useKudoImages();

  const [isAnonymous, setIsAnonymous] = useState(false);
  const [anonymousName, setAnonymousName] = useState("");

  const [errors, setErrors] = useState<KudoModalErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const editor = useKudoEditor({
    labels: {
      linkPrompt: t.editor.linkPrompt,
      linkInvalid: t.editor.linkInvalid,
      mentionEmpty: t.recipient.noResults,
      mentionLoading: t.recipient.searching,
    },
    searchMentions: searchKudoMentions,
    onChange: setBody,
  });

  // Catalog is small and static enough to fetch once when the modal opens.
  useEffect(() => {
    let live = true;
    listKudoHashtags().then((rows) => {
      if (live) setCatalog(rows.map((row) => ({ id: row.id, label: row.label })));
    });
    return () => {
      live = false;
    };
  }, []);

  // Debounced recipient search. The cleanup both cancels the pending timer and
  // marks the closure stale, so a slow response for an old query cannot land
  // after a newer one has already resolved.
  useEffect(() => {
    const term = recipientQuery.trim();
    // An empty box shows nothing — but that is DERIVED below rather than
    // written back into state here, so no render cascade and no stale-list
    // flicker between clearing the query and the next result arriving.
    if (term === "") return;

    // The box already holds the name of the person who is already selected, so
    // there is nothing to look up. That happens right after picking an option (the
    // handler writes the name into the query) and on mount with a `presetRecipient`
    // — where a search would pop a suggestion list open over a field the sender did
    // not touch. Typing anything changes the query away from the name and search
    // resumes on the next keystroke.
    if (term === recipient?.fullName.trim()) return;

    let live = true;
    const timer = setTimeout(async () => {
      const results = await searchKudoRecipients(term);
      if (live) setRecipientOptions(results);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [recipientQuery, recipient]);

  const translate = useCallback(
    (key: string | undefined) => (key ? (t.errors[key] ?? key) : undefined),
    [t],
  );

  function currentErrors(): KudoModalErrors {
    const raw = validateKudoInput({
      recipientId: recipient?.id ?? null,
      title,
      bodyText: body.text,
      hashtagLabels: hashtags.map((h) => h.label),
      isAnonymous,
      anonymousName,
      imageCount: images.length,
    });

    return {
      recipient: translate(raw.recipient),
      title: translate(raw.title),
      body: translate(raw.body),
      hashtags: translate(raw.hashtags),
      images: translate(raw.images),
      anonymousName: translate(raw.anonymousName),
    };
  }

  async function handleSubmit() {
    const raw = validateKudoInput({
      recipientId: recipient?.id ?? null,
      title,
      bodyText: body.text,
      hashtagLabels: hashtags.map((h) => h.label),
      isAnonymous,
      anonymousName,
      imageCount: images.length,
    });

    if (!isKudoValid(raw) || !recipient) {
      setErrors(currentErrors());
      return;
    }

    setSubmitting(true);
    setErrors({});

    const uploaded = await uploadKudoImages(images);
    if (!uploaded.ok) {
      setSubmitting(false);
      setErrors({
        images: t.errors[
          uploaded.reason === "invalid-file" ? "imageInvalidType" : "imageUploadFailed"
        ],
      });
      return;
    }

    const paths = uploaded.images.map((image) => image.path);
    const result = await submitKudo({
      recipientId: recipient.id,
      title,
      bodyHtml: body.html,
      bodyText: body.text,
      hashtagLabels: hashtags.map((h) => h.label),
      imagePaths: paths,
      mentionIds: body.mentionIds,
      isAnonymous,
      anonymousName: isAnonymous ? anonymousName : null,
    });

    setSubmitting(false);

    if (!result.ok) {
      // The Kudo was rejected, so the images belong to nothing — take them back
      // out rather than leaving them in the bucket forever.
      await removeKudoImages(paths);
      setErrors({
        recipient: translate(result.errors.recipient),
        title: translate(result.errors.title),
        body: translate(result.errors.body),
        hashtags: translate(result.errors.hashtags),
        images: translate(result.errors.images ?? result.errors.form),
        anonymousName: translate(result.errors.anonymousName),
      });
      return;
    }

    clearImages();
    onSubmitted?.(result.kudoId);
    onClose();
  }

  const canSubmit =
    Boolean(recipient) &&
    title.trim() !== "" &&
    body.text.trim() !== "" &&
    hashtags.length >= KUDO_LIMITS.hashtagsMin;

  return (
    <KudoModal
      onCancel={onClose}
      onSubmit={handleSubmit}
      submitting={submitting || !canSubmit}
      recipientOptions={
        recipientQuery.trim() === ""
          ? []
          : recipientOptions.map((r) => ({ id: r.id, name: r.fullName }))
      }
      recipientQuery={recipientQuery}
      onRecipientQueryChange={setRecipientQuery}
      selectedRecipient={recipient ? { id: recipient.id, name: recipient.fullName } : null}
      onSelectRecipient={(option) => {
        setRecipient(
          recipientOptions.find((r) => r.id === option.id) ?? {
            id: option.id,
            fullName: option.name,
            avatarUrl: null,
            department: null,
          },
        );
        setRecipientQuery(option.name);
      }}
      titleValue={title}
      onTitleChange={setTitle}
      editorSlot={
        <KudoEditorContent
          editor={editor.editor}
          isEmpty={editor.isEmpty}
          placeholder={t.editor.placeholder}
        />
      }
      onToolbarCommand={editor.runCommand}
      isToolbarActive={editor.isActive}
      toolbarLabels={{
        bold: t.editor.bold,
        italic: t.editor.italic,
        strikethrough: t.editor.strike,
        "ordered-list": t.editor.orderedList,
        link: t.editor.link,
        quote: t.editor.quote,
      }}
      communityGuidelinesHref={communityGuidelinesHref}
      hashtagCatalog={catalog}
      selectedHashtags={hashtags}
      onAddHashtag={(tag) =>
        setHashtags((current) =>
          current.length >= KUDO_LIMITS.hashtagsMax || current.some((h) => sameTag(h.label, tag.label))
            ? current
            : [...current, tag],
        )
      }
      onRemoveHashtag={(id) => setHashtags((current) => current.filter((h) => h.id !== id))}
      onCreateHashtag={(label) =>
        setHashtags((current) =>
          current.length >= KUDO_LIMITS.hashtagsMax ||
          label.trim() === "" ||
          current.some((h) => sameTag(h.label, label))
            ? current
            : // Provisional client-side id; the server upserts by normalized
              // label and returns the real row, so this never reaches the DB.
              [...current, { id: `new:${label.trim().toLowerCase()}`, label: label.trim() }],
        )
      }
      images={images.map((image) => ({ id: image.id, url: image.previewUrl }))}
      onAddImage={(files) => {
        const rejected = addImages(files);
        if (rejected) setErrors((e) => ({ ...e, images: t.errors.imageInvalidType }));
      }}
      onRemoveImage={removeImage}
      isAnonymous={isAnonymous}
      onAnonymousChange={setIsAnonymous}
      anonymousName={anonymousName}
      onAnonymousNameChange={setAnonymousName}
      errors={errors}
      labels={{
        title: t.modalTitle,
        recipientLabel: t.recipient.label,
        recipientPlaceholder: t.recipient.placeholder,
        noRecipientResults: t.recipient.noResults,
        titleFieldLabel: t.title.label,
        titleFieldPlaceholder: t.title.placeholder,
        titleHintExample: t.title.hintExample,
        titleHintUsage: t.title.hintUsage,
        communityGuidelinesLabel: t.editor.communityStandards,
        editorPlaceholder: t.editor.placeholder,
        mentionHint: t.editor.mentionHint,
        hashtagLabel: t.hashtags.label,
        imageLabel: t.images.label,
        maxCountSuffix: t.hashtags.max,
        anonymousLabel: t.anonymous.label,
        anonymousNameLabel: t.anonymous.namePlaceholder,
        anonymousNamePlaceholder: t.anonymous.namePlaceholder,
        removeHashtagAriaLabel: t.hashtags.remove,
        removeImageAriaLabel: t.images.remove,
        cancelLabel: t.actions.cancel,
        submitLabel: submitting ? t.actions.submitting : t.actions.submit,
      }}
    />
  );
}

/** Matches the `slug` generated column: lower(btrim(label)). */
function sameTag(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
