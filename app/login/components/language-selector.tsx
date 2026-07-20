"use client";

import { useEffect, useRef, useState } from "react";

type Locale = "vi" | "en";

const LOCALE_LABEL: Record<Locale, string> = {
  vi: "VN",
  en: "EN",
};

const LOCALE_OPTIONS: Locale[] = ["vi", "en"];

interface LanguageSelectorProps {
  /** Current locale. Design default is "vi" (VN flag + "VN"). */
  locale: Locale;
  /** Called when the user picks a language from the dropdown. */
  onChange?: (locale: Locale) => void;
}

/**
 * Header language switcher: flag + code + chevron, opens a VN/EN dropdown on click.
 * Only VN has a flag asset from the design (no invented EN flag) — EN renders as a text option.
 */
export function LanguageSelector({ locale, onChange = () => {} }: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-0.5 rounded px-4 py-4 text-white transition-colors duration-200 hover:bg-white/10"
      >
        <span className="flex items-center gap-1">
          {locale === "vi" ? (
            // eslint-disable-next-line @next/next/no-img-element -- small static vector icon
            <img src="/login/vn-flag.svg" alt="" width={24} height={24} />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center text-xs font-bold">
              EN
            </span>
          )}
          <span className="text-base font-bold leading-6 tracking-[0.15px]">
            {LOCALE_LABEL[locale]}
          </span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- small static vector icon */}
        <img
          src="/login/chevron-down.svg"
          alt=""
          width={24}
          height={24}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          className="absolute right-0 z-20 mt-1 w-28 overflow-hidden rounded-md border border-[#2E3940] bg-[#0b0f12] shadow-lg"
        >
          {LOCALE_OPTIONS.map((option) => (
            <li key={option} role="option" aria-selected={option === locale}>
              <button
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center px-4 py-2 text-left text-sm font-bold text-white transition-colors duration-200 hover:bg-white/10 ${
                  option === locale ? "bg-white/5" : ""
                }`}
              >
                {LOCALE_LABEL[option]}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
