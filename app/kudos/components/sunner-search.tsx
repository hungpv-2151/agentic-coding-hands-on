"use client";

import { useId, useState, type FormEvent, type SVGProps } from "react";

export interface SunnerSearchProps {
  /** Field placeholder, e.g. "Tìm kiếm" (mm:2940:14833, TC d3877e54). */
  placeholder: string;
  /** Fires with the trimmed term on Enter or icon click. Never called empty. */
  onSearch: (term: string) => void;
  /** Hard cap on input length (TC 9e689933: 100 accepted, 101 rejected). */
  maxLength: number;
}

// mm:I2940:14833;186:2759 (MM_MEDIA_Search) — local to this file because the
// shared `components/icons.tsx` set is out of this phase's file ownership.
function IconSearch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M9.5 3C11.2239 3 12.8772 3.68482 14.0962 4.90381C15.3152 6.12279 16 7.77609 16 9.5C16 11.11 15.41 12.59 14.44 13.73L14.71 14H15.5L20.5 19L19 20.5L14 15.5V14.71L13.73 14.44C12.59 15.41 11.11 16 9.5 16C7.77609 16 6.12279 15.3152 4.90381 14.0962C3.68482 12.8772 3 11.2239 3 9.5C3 7.77609 3.68482 6.12279 4.90381 4.90381C6.12279 3.68482 7.77609 3 9.5 3ZM9.5 5C7 5 5 7 5 9.5C5 12 7 14 9.5 14C12 14 14 12 14 9.5C14 7 12 5 9.5 5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * "Tìm kiếm profile Sunner" search field (MoMorph screen `MaZUn5xHXZ`, design
 * item `B.7.3`, node 2940:14833).
 *
 * Unlike the write bar in `board-hero.tsx`, spec B.7.3 is a genuine text
 * input ("Gõ: nhập từ khóa / Enter/Click icon: thực hiện tìm kiếm"), so this
 * renders a controlled `<input>` inside a `<form>` rather than a button.
 * Submission is blocked when the trimmed value is empty (TC 9e689933) and the
 * native `maxLength` attribute enforces the 100-character cap up front rather
 * than truncating after the fact.
 *
 * The Figma instance's own box model (border ~0.68px, radius ~46.4px, 10.9px
 * type) is a non-uniform-scale export artifact of resizing the shared pill
 * button component (186:2757, the same one `board-hero.tsx`'s write bar
 * uses) — not a deliberately designed sub-pixel style. This reproduces the
 * design intent (a smaller pill search field, ~39px tall) with clean values:
 * a 1px `border-bronze` border, `rounded-full`, and a readable 11px/500 label
 * matching the family's font scale, instead of copying the fractional export.
 * Width is intentionally not fixed to the instance's 219px — the field fills
 * whatever space its container (e.g. `BoardHero`'s children slot) gives it.
 */
export function SunnerSearch({ placeholder, onSearch, maxLength }: SunnerSearchProps) {
  const [value, setValue] = useState("");
  const inputId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = value.trim();
    if (!term) return;
    onSearch(term);
  }

  return (
    // mm:2940:14833 (B.7.3_Tìm kiếm sunner)
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex h-[39px] items-center gap-1.5 rounded-full border border-bronze bg-gold/10 px-3 transition-colors duration-200 focus-within:border-gold"
    >
      <button
        type="submit"
        aria-label={placeholder}
        className="flex shrink-0 items-center justify-center text-white"
      >
        <IconSearch className="h-4 w-4" />
      </button>
      <label htmlFor={inputId} className="sr-only">
        {placeholder}
      </label>
      <input
        id={inputId}
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full min-w-0 bg-transparent text-[11px] font-medium tracking-[0.1px] text-white placeholder:text-white/70 focus:outline-none"
      />
    </form>
  );
}
