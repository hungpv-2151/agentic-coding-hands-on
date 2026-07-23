import Image from "next/image";
import Link from "next/link";
import { Montserrat, Montserrat_Alternates } from "next/font/google";

// Figma spec (node 5001:14800 "mms_7_Footer"): nav links use Montserrat 700,
// the copyright line uses Montserrat Alternates 700.
const montserrat = Montserrat({ weight: "700", subsets: ["latin", "vietnamese"] });
const montserratAlternates = Montserrat_Alternates({ weight: "700", subsets: ["latin", "vietnamese"] });

export interface FooterNavLink {
  label: string;
  href: string;
  /** Highlighted pill background — Figma shows "Award Information" this way. */ highlighted?: boolean;
}

interface SiteFooterProps {
  navLinks?: FooterNavLink[];
  copyright?: string;
}

const DEFAULT_NAV_LINKS: FooterNavLink[] = [
  { label: "About SAA 2025", href: "#about" },
  { label: "Award Information", href: "/awards", highlighted: true },
  { label: "Sun* Kudos", href: "/kudos" },
  { label: "Tiêu chuẩn chung", href: "/awards" },
];

/**
 * Homepage footer (Figma node 5001:14800): logo, nav links, and the
 * copyright line, all on one row on wide viewports.
 */
export function SiteFooter({
  navLinks = DEFAULT_NAV_LINKS,
  copyright = "Bản quyền thuộc về Sun* © 2025",
}: SiteFooterProps) {
  return (
    // mm:5001:14800
    <footer className="flex w-full flex-col items-center justify-between gap-6 border-t border-[#2E3940] px-6 py-10 sm:px-10 lg:flex-row lg:px-22">
      <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-20">
        {/* mm:I5001:14800;342:1408;178:1030 */}
        <Image src="/home/sun-logo.png" alt="Sun* Annual Awards 2025" width={69} height={64} className="h-16 w-auto" />

        <nav className={`${montserrat.className} flex flex-wrap items-center justify-center gap-4 lg:gap-12`}>
          {navLinks.map((link) => (
            // mm:I5001:14800;342:1410
            <Link
              key={link.href}
              href={link.href}
              className={`rounded px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] transition-colors duration-200 hover:text-[#FFEA9E] ${
                link.highlighted ? "bg-[rgba(255,234,158,0.10)] text-white" : "text-white"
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
