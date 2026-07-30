"use client";

import { useState } from "react";
import type { KeyboardEvent } from "react";
import { KudoAddButton } from "./kudo-add-button";
import { IconRemoveTiny } from "./kudo-modal-icons";
import type { KudoHashtagOption } from "./kudo-modal-types";

const MAX_HASHTAGS = 5;

interface HashtagFieldProps {
  label: string;
  maxCountSuffix: string;
  removeAriaLabel: string;
  catalog: KudoHashtagOption[];
  selected: KudoHashtagOption[];
  onAdd: (hashtag: KudoHashtagOption) => void;
  onRemove: (hashtagId: string) => void;
  onCreate: (label: string) => void;
  error?: string;
}

/**
 * "Hashtag" (Figma node 520:9890, mms_E): label + chips already attached +
 * the "+ Hashtag" add trigger. Spec E says the button opens a catalog
 * dropdown, and typing a new value creates a chip (clarifications.md) — both
 * are supported by the popover below. The design's single static frame only
 * shows the empty state, so the chip's pill styling is derived from this
 * modal's own field chrome (border-bronze / bg-white), not lifted from a
 * populated Figma example.
 */
export function HashtagField({
  label,
  maxCountSuffix,
  removeAriaLabel,
  catalog,
  selected,
  onAdd,
  onRemove,
  onCreate,
  error,
}: HashtagFieldProps) {
  const [isPickerOpen, setPickerOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const selectedIds = new Set(selected.map((tag) => tag.id));
  const availableCatalog = catalog.filter((tag) => !selectedIds.has(tag.id));
  const atMax = selected.length >= MAX_HASHTAGS;

  function submitDraft() {
    const trimmed = draft.trim();
    if (trimmed.length > 0) {
      onCreate(trimmed);
    }
    setDraft("");
    setPickerOpen(false);
  }

  function handleDraftKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      submitDraft();
    }
  }

  return (
    // mm:I520:11647;520:9890
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      {/* mm:I520:11647;520:9891 */}
      <div className="flex shrink-0 items-center gap-0.5 lg:w-[108px]">
        <span className="text-[22px] leading-7 font-bold text-ink">{label}</span>
        <span className="text-base leading-5 font-bold text-[#CF1322]">*</span>
      </div>

      {/* mm:I520:11647;662:8595 */}
      <div className="relative flex flex-1 flex-wrap items-center gap-2">
        {selected.map((tag) => (
          <span
            key={tag.id}
            className="flex items-center gap-2 rounded-lg border border-bronze bg-white px-3 py-1.5 text-base leading-6 font-bold tracking-[0.15px] text-ink"
          >
            #{tag.label}
            <button type="button" onClick={() => onRemove(tag.id)} aria-label={`${removeAriaLabel}: ${tag.label}`}>
              <IconRemoveTiny width={10} height={10} className="text-[#999999]" aria-hidden="true" />
            </button>
          </span>
        ))}

        {!atMax && (
          <>
            <KudoAddButton label={label} maxCountSuffix={maxCountSuffix} onClick={() => setPickerOpen((v) => !v)} />

            {isPickerOpen && (
              <div className="absolute top-full left-0 z-10 mt-2 w-64 rounded-lg border border-bronze bg-white p-2 shadow-lg">
                <input
                  autoFocus
                  type="text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleDraftKeyDown}
                  onBlur={submitDraft}
                  className="mb-2 w-full rounded border border-bronze px-2 py-1 text-sm text-ink focus:outline-none"
                />
                <ul role="listbox" className="max-h-40 overflow-y-auto">
                  {availableCatalog.map((tag) => (
                    <li key={tag.id}>
                      <button
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          onAdd(tag);
                          setPickerOpen(false);
                        }}
                        className="w-full rounded px-2 py-1.5 text-left text-sm text-ink hover:bg-gold/20"
                      >
                        #{tag.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {error && <p className="text-sm text-[#CF1322] lg:ml-[124px]">{error}</p>}
    </div>
  );
}
