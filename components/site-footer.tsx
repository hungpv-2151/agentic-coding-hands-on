import Image from "next/image";
import { montserrat, montserratAlternates } from "@/styles/fonts";
import { SiteNav, type SiteNavItem } from "./site-nav";

interface SiteFooterProps {
  /** "login" = centered copyright only. "home" = logo + nav + copyright row. */
  variant: "login" | "home";
  copyright: string;
  /** Home-only: nav links (localized by the caller). Ignored for "login". */
  navLinks?: SiteNavItem[];
}

const DEFAULT_NAV_LINKS: SiteNavItem[] = [
  { label: "About SAA 2025", href: "/" },
  { label: "Awards Information", href: "/awards" },
  { label: "Sun* Kudos", href: "/kudos" },
];

/**
 * Shared bottom bar for `/login` (centered copyright only) and `/` (Figma
 * node 5001:14800 "mms_7_Footer": logo, nav links, copyright). The active
 * footer link (matched by path in `SiteNav`) gets a gold-tint pill + glow.
 */
export function SiteFooter({ variant, copyright, navLinks = DEFAULT_NAV_LINKS }: SiteFooterProps) {
  if (variant === "login") {
    return (
      <footer className="relative z-10 flex w-full items-center justify-center border-t border-divider px-6 py-6 sm:px-[90px] sm:py-10">
        <p className="text-center text-sm font-bold leading-6 text-white sm:text-base">{copyright}</p>
      </footer>
    );
  }

  return (
    // mm:5001:14800
    <footer className="flex w-full flex-col items-center justify-between gap-6 border-t border-divider px-6 py-10 sm:px-10 lg:flex-row lg:px-22">
      <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-20">
        {/* mm:I5001:14800;342:1408;178:1030 */}
        <Image src="/assets/images/sun-logo.png" alt="Sun* Annual Awards 2025" width={69} height={64} className="h-16 w-auto" />

        {/* mm:I5001:14800;342:1410 */}
        <SiteNav variant="footer" items={navLinks} fontClassName={montserrat.className} />
      </div>

      {/* mm:I5001:14800;342:1413 */}
      <p className={`${montserratAlternates.className} text-base leading-6 text-white`}>{copyright}</p>
    </footer>
  );
}
