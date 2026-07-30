import { ReactRenderer } from "@tiptap/react";
import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import type { MentionNodeAttrs } from "@tiptap/extension-mention";
import type { KudoRecipient } from "@/types/kudos";
import { MentionList, type MentionListHandle } from "./mention-list";

type KudoSuggestionProps = SuggestionProps<KudoRecipient, MentionNodeAttrs>;

/**
 * Suggestion wiring for the `@`-mention extension.
 *
 * The roster is fetched from the SERVER on every query rather than held in the
 * browser: the directory is every Sunner in the company, and shipping it to the
 * client would be both wasteful and a disclosure the RLS policy is there to
 * prevent.
 *
 * Positioned by hand against `clientRect`. Tiptap's examples reach for tippy.js
 * here; one absolutely-positioned div is not worth another dependency in a repo
 * this lean.
 */

const DEBOUNCE_MS = 250;

export interface MentionSuggestionOptions {
  search: (term: string) => Promise<KudoRecipient[]>;
  emptyLabel: string;
  loadingLabel: string;
}

export function createMentionSuggestion({
  search,
  emptyLabel,
  loadingLabel,
}: MentionSuggestionOptions) {
  // Debounce state is per-suggestion-instance, deliberately. Held at module
  // scope it would be shared by every editor on the page, so two concurrent
  // Tiptap instances would cancel each other's timers and discard each other's
  // results via the shared ticket counter. Only one Kudo modal is mounted at a
  // time today, which is exactly why this would have been a puzzling bug later
  // rather than an obvious one now.
  const debouncedSearch = createDebouncedSearch(search);

  return {
    char: "@",

    // The plugin calls this on every keystroke. Returning the current query
    // immediately and letting the component show a loading state keeps typing
    // responsive; the debounce is what protects the server.
    items: async ({ query }: { query: string }) => debouncedSearch(query),

    render: () => {
      let component: ReactRenderer<MentionListHandle> | null = null;
      let container: HTMLDivElement | null = null;

      function place(rect: DOMRect | null) {
        if (!container || !rect) return;
        container.style.left = `${rect.left}px`;
        // Below the caret, unless that would fall off-screen.
        const below = rect.bottom + 8;
        const wouldOverflow = below + 240 > window.innerHeight;
        container.style.top = wouldOverflow ? `${rect.top - 248}px` : `${below}px`;
      }

      return {
        onStart: (props: KudoSuggestionProps) => {
          component = new ReactRenderer(MentionList, {
            props: {
              items: props.items,
              loading: false,
              emptyLabel,
              loadingLabel,
              command: props.command,
            },
            editor: props.editor,
          });

          container = document.createElement("div");
          container.style.position = "fixed";
          container.style.zIndex = "70"; // above the modal (z-50)
          container.appendChild(component.element);
          document.body.appendChild(container);
          place(props.clientRect?.() ?? null);
        },

        onUpdate: (props: KudoSuggestionProps) => {
          component?.updateProps({
            items: props.items,
            loading: false,
            emptyLabel,
            loadingLabel,
            command: props.command,
          });
          place(props.clientRect?.() ?? null);
        },

        onKeyDown: (props: SuggestionKeyDownProps) => {
          if (props.event.key === "Escape") {
            // Swallow it: Escape should dismiss the suggestion list, not close
            // the whole modal out from under someone mid-mention.
            props.event.stopPropagation();
            return true;
          }
          return component?.ref?.onKeyDown(props.event) ?? false;
        },

        onExit: () => {
          component?.destroy();
          container?.remove();
          component = null;
          container = null;
        },
      };
    },
  };
}

/**
 * Collapse a burst of keystrokes into one request, and make sure a slow earlier
 * response cannot overwrite a newer one.
 *
 * Returns a closure so each caller gets its own timer and ticket counter — see
 * the note in `createMentionSuggestion`.
 */
function createDebouncedSearch(search: (term: string) => Promise<KudoRecipient[]>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let latest = 0;

  return function debouncedSearch(query: string): Promise<KudoRecipient[]> {
    const ticket = ++latest;

    return new Promise((resolve) => {
      if (timer) clearTimeout(timer);

      timer = setTimeout(async () => {
        const results = await search(query);
        // A newer query has been issued since this one started — discard.
        resolve(ticket === latest ? results : []);
      }, DEBOUNCE_MS);
    });
  };
}
