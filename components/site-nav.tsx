"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface SiteNavItem {
  label: string;
  href: string;
}

interface SiteNavProps {
  /** header = gold text + underline + glow when active. footer = gold-tint pill + glow. */
  variant: "header" | "footer";
  items: SiteNavItem[];
  /** Font class from the server component (next/font instance). */
  fontClassName?: string;
}

// Active-link detection lives here because `usePathname` is a client hook — the
// server-rendered header/footer extract their nav into this Client Component so
// the current route highlights the right item on load and on navigation
// (Next.js 16 App Router; see next docs "Link" → active-link example).
const NAV_STYLES = {
  header: {
    nav: "hidden items-center gap-6 md:flex",
    base: "px-4 py-4 text-sm font-bold tracking-[0.1px] transition-colors duration-200",
    active: "border-b border-gold",
    inactive: "text-white hover:text-gold",
    textActive: "text-gold [text-shadow:0_4px_4px_rgba(0,0,0,0.25),0_0_6px_#FAE287]",
    textInactive: "",
  },
  footer: {
    nav: "flex flex-wrap items-center justify-center gap-4 lg:gap-12",
    base: "rounded px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] transition-colors duration-200 text-white",
    active: "bg-gold/10",
    inactive: "hover:text-gold",
    textActive: "[text-shadow:0_4px_4px_rgba(0,0,0,0.25),0_0_6px_#FAE287]",
    textInactive: "",
  },
} as const;

/** Shared header/footer nav that highlights the item matching the current path. */
export function SiteNav({ variant, items, fontClassName = "" }: SiteNavProps) {
  const pathname = usePathname();
  const styles = NAV_STYLES[variant];

  return (
    <nav className={`${fontClassName} ${styles.nav}`}>
      {items.map((item, index) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={`${item.href}-${index}`}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`${styles.base} ${isActive ? styles.active : styles.inactive}`}
          >
            <span className={isActive ? styles.textActive : styles.textInactive}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
