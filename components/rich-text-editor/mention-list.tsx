"use client";

import { forwardRef, useImperativeHandle, useState } from "react";
import type { KudoRecipient } from "@/types/kudos";

export interface MentionListHandle {
  /** Returns true when the key was consumed, so the editor leaves it alone. */
  onKeyDown: (event: KeyboardEvent) => boolean;
}

interface MentionListProps {
  items: KudoRecipient[];
  loading: boolean;
  emptyLabel: string;
  loadingLabel: string;
  command: (item: { id: string; label: string }) => void;
}

/**
 * The `@`-mention suggestion dropdown (test cases ID-12, ID-13, ID-33).
 *
 * Keyboard handling lives here rather than in the suggestion plugin because the
 * list owns the selection index. Arrow keys and Enter are consumed so they move
 * through suggestions instead of moving the caret or inserting a newline.
 */
export const MentionList = forwardRef<MentionListHandle, MentionListProps>(
  function MentionList({ items, loading, emptyLabel, loadingLabel, command }, ref) {
    const [selected, setSelected] = useState(0);

    // A fresh result set invalidates the old highlight. Adjusted during render
    // rather than in an effect — React re-runs this component immediately
    // without painting the stale highlight first, where an effect would cause a
    // visible flash and a cascading render.
    const [renderedItems, setRenderedItems] = useState(items);
    if (renderedItems !== items) {
      setRenderedItems(items);
      setSelected(0);
    }

    function select(index: number) {
      const item = items[index];
      if (item) command({ id: item.id, label: item.fullName });
    }

    useImperativeHandle(ref, () => ({
      onKeyDown: (event) => {
        if (items.length === 0) return false;

        if (event.key === "ArrowUp") {
          setSelected((i) => (i + items.length - 1) % items.length);
          return true;
        }
        if (event.key === "ArrowDown") {
          setSelected((i) => (i + 1) % items.length);
          return true;
        }
        if (event.key === "Enter") {
          select(selected);
          return true;
        }
        return false;
      },
    }));

    if (loading) {
      return <Shell><p className="px-3 py-2 text-sm text-ink/60">{loadingLabel}</p></Shell>;
    }

    if (items.length === 0) {
      return <Shell><p className="px-3 py-2 text-sm text-ink/60">{emptyLabel}</p></Shell>;
    }

    return (
      <Shell>
        <ul role="listbox" className="max-h-60 overflow-y-auto py-1">
          {items.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                role="option"
                aria-selected={index === selected}
                onMouseEnter={() => setSelected(index)}
                onClick={() => select(index)}
                className={`flex w-full flex-col items-start px-3 py-2 text-left text-sm transition-colors ${
                  index === selected ? "bg-gold/20 text-ink" : "text-ink hover:bg-gold/10"
                }`}
              >
                <span className="font-medium">{item.fullName}</span>
                {item.department && (
                  <span className="text-xs text-ink/60">{item.department}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Shell>
    );
  },
);

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-64 overflow-hidden rounded-lg border border-[#998C5F] bg-white shadow-lg">
      {children}
    </div>
  );
}
