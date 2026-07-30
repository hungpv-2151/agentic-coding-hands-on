"use client";

import { EditorContent, type Editor } from "@tiptap/react";

interface KudoEditorContentProps {
  editor: Editor | null;
  isEmpty: boolean;
  placeholder: string;
}

/**
 * The editing surface injected into `EditorField`'s `editorSlot`.
 *
 * The placeholder is rendered here rather than through Tiptap's Placeholder
 * extension: that would be a seventh dependency for one line of grey text, and
 * an overlay costs nothing. `pointer-events-none` keeps it from swallowing the
 * click that should place the caret.
 *
 * `editor` is null on the very first render — `useEditor` runs with
 * `immediatelyRender: false` to avoid an SSR hydration mismatch — so the
 * placeholder box stands in until the editor mounts, preserving the layout.
 */
export function KudoEditorContent({ editor, isEmpty, placeholder }: KudoEditorContentProps) {
  return (
    // mm:I520:11647;520:9886
    <div className="relative">
      {isEmpty && (
        <p
          aria-hidden="true"
          className="pointer-events-none absolute left-6 top-3 text-base leading-6 font-bold tracking-[0.15px] text-[#999999]"
        >
          {placeholder}
        </p>
      )}

      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div className="min-h-[120px] px-6 py-3" />
      )}
    </div>
  );
}
