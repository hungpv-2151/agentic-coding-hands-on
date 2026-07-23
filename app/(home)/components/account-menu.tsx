"use client";

import { Montserrat } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

// Header account control (Figma: Dropdown-profile, screen z4sCl3_Qtk).
// Unauthenticated: the Profile icon is a plain link to `loginHref`, no dropdown.
// Authenticated: the icon tints gold (#FAE287) and toggles a dark dropdown
// panel with "Profile" (person icon) and "Logout" (chevron icon) items.
// Presentational only — `onLogout` is a callback prop, no auth logic here.
const montserrat = Montserrat({ weight: "700", subsets: ["latin", "vietnamese"] });

const GOLD = "#FAE287";

interface AccountMenuLabels {
  profile: string;
  logout: string;
}

interface AccountMenuProps {
  isAuthenticated?: boolean;
  onLogout?: () => void;
  profileHref?: string;
  loginHref?: string;
  labels?: AccountMenuLabels;
}

const DEFAULT_LABELS: AccountMenuLabels = { profile: "Profile", logout: "Logout" };

/** Filled person silhouette — matches the Figma "Profile" row icon. */
function PersonIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2.25c-3.5 0-7.5 1.71-7.5 4.5V20a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-1.25c0-2.79-4-4.5-7.5-4.5Z" />
    </svg>
  );
}

/** Chevron-right — matches the Figma "Logout" row icon. */
function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

/** Simple user/profile glyph for the collapsed header control (both states share this shape). */
function ProfileGlyph({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3.75a3.375 3.375 0 1 1 0 6.75 3.375 3.375 0 0 1 0-6.75ZM12 20.25a8.23 8.23 0 0 1-5.94-2.53c.72-2.16 3.16-3.72 5.94-3.72s5.22 1.56 5.94 3.72a8.23 8.23 0 0 1-5.94 2.53Z" />
    </svg>
  );
}

/** One row inside the dropdown panel — pixel-matches the Figma list-item variants. */
function MenuItem({
  icon,
  children,
  ...rest
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`${montserrat.className} flex w-full items-center justify-between gap-4 rounded px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] text-white outline-none transition-colors hover:bg-[#FAE287]/10 focus-visible:bg-[#FAE287]/10`}
      {...rest}
    >
      <span>{children}</span>
      {icon}
    </button>
  );
}

/**
 * Header Profile icon + account dropdown. Toggles open/close on click, closes
 * on outside-click and Esc, and supports Enter/Space to open via the native
 * `<button>` semantics (test cases ID-30..35).
 */
export function AccountMenu({
  isAuthenticated = false,
  onLogout,
  profileHref = "/profile",
  loginHref = "/login",
  labels = DEFAULT_LABELS,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const router = useRouter();

  const close = useCallback(() => setOpen(false), []);

  // Outside-click closes the dropdown.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, close]);

  // Esc closes the dropdown.
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, close]);

  if (!isAuthenticated) {
    return (
      <Link
        href={loginHref}
        aria-label={labels.profile}
        className="flex h-6 w-6 items-center justify-center text-white transition-opacity hover:opacity-80"
      >
        <ProfileGlyph className="h-6 w-6" />
      </Link>
    );
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex h-6 w-6 items-center justify-center transition-opacity hover:opacity-80"
        style={{ color: GOLD }}
      >
        <ProfileGlyph className="h-6 w-6" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-10 mt-2 flex w-max min-w-[133px] flex-col items-start rounded-lg border border-[#998C5F] bg-[#00070C] p-1.5"
        >
          <MenuItem
            icon={<PersonIcon className="h-6 w-6" />}
            onClick={() => {
              close();
              router.push(profileHref);
            }}
          >
            {labels.profile}
          </MenuItem>
          <MenuItem
            icon={<ChevronIcon className="h-6 w-6" />}
            onClick={() => {
              close();
              onLogout?.();
            }}
          >
            {labels.logout}
          </MenuItem>
        </div>
      )}
    </div>
  );
}
