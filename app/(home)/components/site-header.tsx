import Image from "next/image";
import Link from "next/link";
import { Montserrat } from "next/font/google";
import { IconBell, IconChevronDown, IconUserProfile } from "./icons";

// Figma spec (node 2167:9091 "mms_A1_Header") uses Montserrat 700 for every
// nav/control label. Loaded at module scope of this file only (see
// app/prelaunch/countdown.tsx for the established pattern).
const montserrat = Montserrat({ weight: "700", subsets: ["latin", "vietnamese"] });

export interface HeaderNavLink {
  label: string;
  href: string;
  /** Selected/current-page state — gold text + underline + glow (Figma "Selected state"). */
  active?: boolean;
}

interface SiteHeaderProps {
  navLinks?: HeaderNavLink[];
  /** Two-letter locale code shown next to the flag, e.g. "VN" / "EN". */
  localeLabel?: string;
  hasNotification?: boolean;
  /**
   * Consumer-supplied account control (avatar dropdown when authenticated,
   * etc.) — Phase 02 wires the real thing. Defaults to a static placeholder
   * profile button so this component renders standalone.
   */
  accountSlot?: React.ReactNode;
}

const DEFAULT_NAV_LINKS: HeaderNavLink[] = [
  { label: "About SAA 2025", href: "#about", active: true },
  { label: "Award Information", href: "/awards" },
  { label: "Sun* Kudos", href: "/kudos" },
];

/** Placeholder profile button shown when no `accountSlot` is supplied. */
function DefaultAccountButton() {
  return (
    <Link
      href="/login"
      aria-label="Account"
      className="flex h-10 w-10 items-center justify-center rounded border border-[#998C5F] text-white transition-colors duration-200 hover:bg-white/10"
    >
      {/* mm:I2167:9091;186:1597;186:1420 */}
      <IconUserProfile width={24} height={24} />
    </Link>
  );
}

/**
 * Homepage top bar (Figma node 2167:9091): logo, center nav, and a right
 * control cluster (language, notification bell, account slot). Presentational
 * only — no auth/i18n logic, see integration contract in phase-01 plan.
 */
export function SiteHeader({
  navLinks = DEFAULT_NAV_LINKS,
  localeLabel = "VN",
  hasNotification = true,
  accountSlot,
}: SiteHeaderProps) {
  return (
    // mm:2167:9091
    <header
      className={`${montserrat.className} relative z-20 flex w-full items-center justify-between bg-[rgba(16,20,23,0.8)] px-6 py-3 sm:px-10 lg:px-36`}
    >
      <div className="flex items-center gap-16">
        {/* mm:I2167:9091;178:1033;178:1030 */}
        <Link href="/" aria-label="Sun* Annual Awards 2025" className="shrink-0">
          <Image src="/home/sun-logo.png" alt="Sun* Annual Awards 2025" width={52} height={48} priority className="h-12 w-auto" />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => (
            // mm:I2167:9091;186:1579
            <Link
              key={link.href}
              href={link.href}
              className={`px-4 py-4 text-sm font-bold tracking-[0.1px] transition-colors duration-200 ${
                link.active
                  ? "border-b border-[#FFEA9E] text-[#FFEA9E] [text-shadow:0_4px_4px_rgba(0,0,0,0.25),0_0_6px_#FAE287]"
                  : "text-white hover:text-[#FFEA9E]"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        {/* mm:I2167:9091;186:1696 */}
        <button
          type="button"
          aria-label={`Language: ${localeLabel}`}
          className="flex items-center gap-0.5 rounded px-4 py-4 text-white transition-colors duration-200 hover:bg-white/10"
        >
          <span className="flex items-center gap-1">
            {/* mm:I2167:9091;186:1696;186:1821;186:1709;178:1010 */}
            {/* eslint-disable-next-line @next/next/no-img-element -- small static vector flag */}
            <img src="/home/flag-vn.svg" alt="" width={20} height={15} />
            <span className="text-base font-bold leading-6 tracking-[0.15px]">{localeLabel}</span>
          </span>
          {/* mm:I2167:9091;186:1696;186:1821;186:1441 */}
          <IconChevronDown width={24} height={24} />
        </button>

        {/* mm:I2167:9091;186:2101 */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded text-white transition-colors duration-200 hover:bg-white/10"
        >
          <IconBell width={24} height={24} />
          {hasNotification && (
            // mm:I2167:9091;186:2101;186:2089
            <span className="absolute right-[9px] top-[9px] h-2 w-2 rounded-full bg-[#D4271D]" />
          )}
        </button>

        {/* mm:I2167:9091;186:1597 */}
        {accountSlot ?? <DefaultAccountButton />}
      </div>
    </header>
  );
}
