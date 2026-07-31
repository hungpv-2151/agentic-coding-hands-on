"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { IconChevronDown } from "@/components/icons";
import type { FilterOption } from "@/types/kudos-board";

export interface BoardFilterDropdownProps {
  /** Trigger label, e.g. "Hashtag" or "Phòng ban" — stays fixed, does not swap to the selection. */
  label: string;
  options: FilterOption[];
  /** Selected option value, or null when nothing is picked. */
  value: string | null;
  onChange: (value: string | null) => void;
}

/** Gold glow on the active row's label — lifted byte-for-byte from the Figma dropdown
 * variant (mm:I563:8026;525:13508;186:1497) and identical to `award-category-nav.tsx`'s
 * ACTIVE_GLOW, so both dropdowns in the app share the same "selected" treatment. */
const ACTIVE_GLOW = "0 4px 4px rgba(0,0,0,0.25), 0 0 6px #FAE287";

/**
 * Single-select filter trigger + popover (Figma "Dropdown Hashtag filter" /
 * "Dropdown Phòng ban", both built from the same `mms_A_Dropdown-List`
 * component). Both board filters share this one component — click an option
 * to apply and close; click the already-active option to clear it.
 *
 * Panel chrome (border-bronze, bg-surface-dropdown, p-1.5, rounded-lg) mirrors
 * `account-menu.tsx`'s dropdown so every popover on the board looks the same.
 */
export function BoardFilterDropdown({ label, options, value, onChange }: BoardFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();

  const close = useCallback(() => setOpen(false), []);

  // Outside click closes the panel (matches account-menu.tsx / language-selector.tsx).
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, close]);

  // Focus lands on the active option (or the first one) as soon as the panel opens.
  useEffect(() => {
    if (!open) return;
    const activeIndex = Math.max(
      0,
      options.findIndex((option) => option.value === value),
    );
    optionRefs.current[activeIndex]?.focus();
  }, [open, options, value]);

  function select(optionValue: string) {
    onChange(optionValue === value ? null : optionValue);
    close();
    triggerRef.current?.focus();
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const count = options.length;
    if (count === 0) return;
    const current = optionRefs.current.findIndex((el) => el === document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      close();
      triggerRef.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      optionRefs.current[(current + 1 + count) % count]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      optionRefs.current[(current - 1 + count) % count]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      optionRefs.current[count - 1]?.focus();
    }
  }

  return (
    // mm:2940:13459 / mm:2940:13460 (trigger button chrome)
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded border border-bronze bg-gold/10 p-4 text-base leading-6 font-bold tracking-[0.15px] text-white transition-colors duration-200 hover:bg-gold/20"
      >
        {label}
        <IconChevronDown
          width={24}
          height={24}
          aria-hidden="true"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        // mm:563:8026 (panel chrome)
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          onKeyDown={handleListKeyDown}
          className="absolute left-0 z-20 mt-2 flex max-h-80 w-max min-w-[160px] flex-col items-start gap-1 overflow-y-auto rounded-lg border border-bronze bg-surface-dropdown p-1.5"
        >
          {options.map((option, index) => {
            const isActive = option.value === value;
            return (
              // mm:I563:8026;525:13508 (active variant) / mm:I563:8026;525:14864 (default)
              <li key={option.value} role="option" aria-selected={isActive} className="w-full">
                <button
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  type="button"
                  onClick={() => select(option.value)}
                  className={`w-full rounded px-4 py-4 text-center text-base leading-6 font-bold tracking-[0.5px] text-white outline-none ${
                    isActive ? "bg-gold/10" : "hover:bg-white/5"
                  }`}
                  style={isActive ? { textShadow: ACTIVE_GLOW } : undefined}
                >
                  {option.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
