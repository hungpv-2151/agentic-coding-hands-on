"use client";

import { useState } from "react";
import { IconChevronDown } from "@/components/icons";
import type { KudoRecipientOption } from "./kudo-modal-types";

interface RecipientFieldProps {
  label: string;
  placeholder: string;
  noResultsLabel?: string;
  options: KudoRecipientOption[];
  query: string;
  onQueryChange: (value: string) => void;
  selected: KudoRecipientOption | null;
  onSelect: (recipient: KudoRecipientOption) => void;
  error?: string;
}

/**
 * "Người nhận" (Figma node 520:9871): bold label left, search input with a
 * dropdown-style chevron right. mm:520:9873 is a search box, not a native
 * `<select>`, so the option list is a simple combobox popover driven by
 * `options`/`query` props — Phase 05 owns the actual filtering.
 */
export function RecipientField({
  label,
  placeholder,
  noResultsLabel,
  options,
  query,
  onQueryChange,
  selected,
  onSelect,
  error,
}: RecipientFieldProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    // mm:I520:11647;520:9871
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
      {/* mm:I520:11647;520:9872 */}
      <div className="flex shrink-0 items-center gap-0.5 lg:w-[146px]">
        <span className="text-[22px] leading-7 font-bold text-ink">{label}</span>
        <span className="text-base leading-5 font-bold text-[#CF1322]">*</span>
      </div>

      {/* mm:I520:11647;520:9873 */}
      <div className="relative flex-1">
        <div
          className={`flex items-center justify-between gap-4 rounded-lg border bg-white px-6 py-4 ${
            error ? "border-[#CF1322]" : "border-bronze"
          }`}
        >
          <input
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-controls="kudo-recipient-listbox"
            aria-invalid={Boolean(error)}
            value={query}
            placeholder={placeholder}
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => setIsOpen(true)}
            onBlur={() => setIsOpen(false)}
            className="w-full bg-transparent text-base leading-6 font-bold tracking-[0.15px] text-ink placeholder:text-[#999999] focus:outline-none"
          />
          <IconChevronDown width={24} height={24} className="shrink-0 text-[#999999]" aria-hidden="true" />
        </div>

        {isOpen && (
          <ul
            id="kudo-recipient-listbox"
            role="listbox"
            className="absolute z-10 mt-2 max-h-60 w-full overflow-y-auto rounded-lg border border-bronze bg-white shadow-lg"
          >
            {options.length === 0 && noResultsLabel && (
              <li className="px-6 py-3 text-sm text-[#999999]">{noResultsLabel}</li>
            )}
            {options.map((option) => (
              <li key={option.id} role="option" aria-selected={selected?.id === option.id}>
                <button
                  type="button"
                  // onMouseDown fires before the input's onBlur closes the list.
                  onMouseDown={(event) => {
                    event.preventDefault();
                    onSelect(option);
                    setIsOpen(false);
                  }}
                  className="w-full px-6 py-3 text-left text-base text-ink hover:bg-gold/20"
                >
                  {option.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="text-sm text-[#CF1322] lg:ml-[162px]">{error}</p>}
    </div>
  );
}
