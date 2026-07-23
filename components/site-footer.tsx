import Image from "next/image";
import Link from "next/link";
import { montserrat, montserratAlternates } from "@/styles/fonts";
import type { FooterNavLink } from "@/types/navigation";

interface SiteFooterProps {
  /** "login" = centered copyright only. "home" = logo + nav + copyright row. */
  variant: "login" | "home";
  copyright: string;
  /** Home-only: nav links. Ignored for "login". */
  navLinks?: FooterNavLink[];
}

const DEFAULT_NAV_LINKS: FooterNavLink[] = [
  { label: "About SAA 2025", href: "/" },
  { label: "Award Information", href: "/awards" },
  { label: "Sun* Kudos", href: "/kudos" },
  { label: "Tiêu chuẩn chung", href: "/awards" },
];

/**
 * Shared bottom bar for `/login` (centered copyright only) and `/` (Figma
 * node 5001:14800 "mms_7_Footer": logo, nav links, copyright).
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
        <Image src="/home/sun-logo.png" alt="Sun* Annual Awards 2025" width={69} height={64} className="h-16 w-auto" />

        <nav className={`${montserrat.className} flex flex-wrap items-center justify-center gap-4 lg:gap-12`}>
          {navLinks.map((link) => (
            // mm:I5001:14800;342:1410
            <Link
              key={link.href}
              href={link.href}
              className={`rounded px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] transition-colors duration-200 hover:text-gold ${
                // TODO: hightlight the current page by check the url path. This is a temporary solution to highlight the current page in the header. The `location` object is not available on the server side, so this will only work on the client side. A more robust solution would be to use Next.js's `usePathname` hook or pass the current path as a prop from the page component.
                link.href ? "bg-gold/10 text-white" : "text-white"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* mm:I5001:14800;342:1413 */}
      <p className={`${montserratAlternates.className} text-base leading-6 text-white`}>{copyright}</p>
    </footer>
  );
}
