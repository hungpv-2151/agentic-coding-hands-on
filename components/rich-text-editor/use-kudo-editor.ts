"use client";

import { useCallback } from "react";
import { useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Mention from "@tiptap/extension-mention";
import type { KudoRecipient } from "@/types/kudos";
import { isAllowedKudoLink } from "@/utils/kudos/sanitize-kudo-html";
import { createMentionSuggestion } from "./mention-suggestion";

/**
 * The Tiptap instance behind the Kudo body.
 *
 * Lives in a hook rather than a component because the toolbar and the editing
 * surface are rendered by two different components in the modal tree
 * (`EditorToolbar` and the `editorSlot` inside `EditorField`). Both need the
 * same editor, so it is owned by their common parent.
 */

export type ToolbarCommandKey =
  | "bold"
  | "italic"
  | "strikethrough"
  | "ordered-list"
  | "link"
  | "quote";

export interface KudoEditorLabels {
  linkPrompt: string;
  linkInvalid: string;
  mentionEmpty: string;
  mentionLoading: string;
}

interface UseKudoEditorOptions {
  labels: KudoEditorLabels;
  searchMentions: (term: string) => Promise<KudoRecipient[]>;
  onChange: (value: { html: string; text: string; mentionIds: string[] }) => void;
}

export interface KudoEditorApi {
  editor: Editor | null;
  isEmpty: boolean;
  runCommand: (key: ToolbarCommandKey) => void;
  isActive: (key: ToolbarCommandKey) => boolean;
}

export function useKudoEditor({
  labels,
  searchMentions,
  onChange,
}: UseKudoEditorOptions): KudoEditorApi {
  const editor = useEditor({
    // Tiptap renders to the DOM. Rendering it during SSR under the App Router
    // produces a hydration mismatch, so the first paint is deliberately
    // deferred to the client.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        // Disabled because the toolbar offers no button for them. Every node
        // the editor can produce must also be in the sanitizer's allowlist and
        // reachable from the UI; leaving these on would let input rules create
        // content the sender cannot undo through the toolbar.
        heading: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        bulletList: false,
        link: {
          openOnClick: false,
          autolink: false,
          // Belt to the sanitizer's braces — the server allowlist is what
          // actually decides, but rejecting here avoids storing a link the
          // reader would never be shown.
          isAllowedUri: (url: string) => isAllowedKudoLink(url),
          HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
        },
      }),
      Mention.configure({
        HTMLAttributes: { class: "kudo-mention" },
        suggestion: createMentionSuggestion({
          search: searchMentions,
          emptyLabel: labels.mentionEmpty,
          loadingLabel: labels.mentionLoading,
        }),
      }),
    ],
    editorProps: {
      attributes: {
        class:
          "kudo-editor-body min-h-[120px] max-h-[320px] overflow-y-auto px-6 py-3 text-base leading-6 text-ink focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor: instance }) => {
      onChange({
        html: instance.getHTML(),
        text: instance.getText(),
        mentionIds: collectMentionIds(instance.getJSON()),
      });
    },
  });

  // Subscribed through useEditorState so the toolbar re-renders as the caret
  // moves; reading editor.isActive() during render would not re-run on its own.
  const marks = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      bold: instance?.isActive("bold") ?? false,
      italic: instance?.isActive("italic") ?? false,
      strikethrough: instance?.isActive("strike") ?? false,
      "ordered-list": instance?.isActive("orderedList") ?? false,
      link: instance?.isActive("link") ?? false,
      quote: instance?.isActive("blockquote") ?? false,
      empty: instance?.isEmpty ?? true,
    }),
  });

  const runCommand = useCallback(
    (key: ToolbarCommandKey) => {
      if (!editor) return;
      const chain = editor.chain().focus();

      switch (key) {
        case "bold":           chain.toggleBold().run(); break;
        case "italic":         chain.toggleItalic().run(); break;
        case "strikethrough":  chain.toggleStrike().run(); break;
        case "ordered-list":   chain.toggleOrderedList().run(); break;
        case "quote":          chain.toggleBlockquote().run(); break;
        case "link":           applyLink(editor, labels); break;
      }
    },
    [editor, labels],
  );

  const isActive = useCallback(
    (key: ToolbarCommandKey) => Boolean(marks?.[key]),
    [marks],
  );

  return { editor, isEmpty: marks?.empty ?? true, runCommand, isActive };
}

/** Prompt for a URL, validate the scheme, then wrap the selection (test ID-31). */
function applyLink(editor: Editor, labels: KudoEditorLabels) {
  const existing = editor.getAttributes("link").href as string | undefined;
  const input = window.prompt(labels.linkPrompt, existing ?? "https://");

  // Cancelled — leave the document untouched.
  if (input === null) return;

  const url = input.trim();
  if (url === "") {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    return;
  }

  if (!isAllowedKudoLink(url)) {
    window.alert(labels.linkInvalid);
    return;
  }

  editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
}

/**
 * Pull the mentioned profile ids out of the document.
 *
 * Read from the structured JSON rather than parsed out of the HTML — the ids
 * are node attributes, and regexing them back out of markup would break the
 * moment the mention's rendering changed.
 */
function collectMentionIds(doc: unknown): string[] {
  const ids = new Set<string>();

  function walk(node: unknown) {
    if (!node || typeof node !== "object") return;
    const record = node as { type?: string; attrs?: { id?: unknown }; content?: unknown[] };

    if (record.type === "mention" && typeof record.attrs?.id === "string") {
      ids.add(record.attrs.id);
    }
    record.content?.forEach(walk);
  }

  walk(doc);
  return [...ids];
}
