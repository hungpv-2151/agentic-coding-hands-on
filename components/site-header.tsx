import Image from "next/image";
import Link from "next/link";
import { montserrat } from "@/styles/fonts";
import { IconBell } from "./icons";
import { LocaleSwitcher } from "./locale-switcher";
import { SiteNav, type SiteNavItem } from "./site-nav";
import type { Locale } from "@/types/i18n";
import type { AccountMenuLabels } from "@/types/account";
import { AccountMenu } from "@/app/(home)/components/account-menu";
import { logout } from "@/app/todo/actions";

interface SiteHeaderProps {
  /** "login" = static logo + LocaleSwitcher only. "home" = logo link + nav + controls. */
  variant: "login" | "home";
  /** Current locale, forwarded to `LocaleSwitcher`. */
  locale: Locale;
  /** Home-only: center nav links (localized by the caller). Ignored for "login". */
  navLinks?: SiteNavItem[];
  /** Home-only: shows the notification-dot on the bell icon. */
  hasNotification?: boolean;
  /** Home-only: consumer-supplied account control (avatar dropdown, etc.). */
  isAuthenticated?: boolean;
  /** Home-only: localized labels for the account dropdown. */
  accountLabels?: AccountMenuLabels;
}

const DEFAULT_NAV_LINKS: SiteNavItem[] = [
  { label: "About SAA 2025", href: "/" },
  { label: "Awards Information", href: "/awards" },
  { label: "Sun* Kudos", href: "/kudos" },
];

/**
 * Shared top bar for `/login` (Figma "LoginHeader") and `/` (Figma node
 * 2167:9091 "mms_A1_Header"). Right-side controls follow the design order
 * Notice → Language → Profile with a 16px gap (`gap-4`). Active-nav
 * highlighting lives in the `SiteNav` client component (`usePathname`).
 */
export function SiteHeader({
  variant,
  locale,
  navLinks = DEFAULT_NAV_LINKS,
  hasNotification = true,
  isAuthenticated,
  accountLabels,
}: SiteHeaderProps) {
  const isHome = variant !== "login";

  return (
    // mm:2167:9091
    <header
      className={`${montserrat.className} relative z-20 flex w-full items-center justify-between bg-header-home px-6 py-3 sm:px-10 lg:px-36`}
    >
      <div className="flex items-center gap-16">
        {/* mm:I2167:9091;178:1033;178:1030 */}
        <Link href="/" aria-label="Sun* Annual Awards 2025" className="shrink-0">
          <Image src="/assets/images/sun-logo.png" alt="Sun* Annual Awards 2025" width={52} height={48} priority className="h-12 w-auto" />
        </Link>

        {/* mm:I2167:9091;186:1579 */}
        {isHome && <SiteNav variant="header" items={navLinks} fontClassName={montserrat.className} />}
      </div>

      <div className="flex items-center gap-4">
        {isHome && (
          // mm:I2167:9091;186:2101 — Notice
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded text-white transition-colors duration-200 hover:bg-white/10"
          >
            <IconBell width={24} height={24} />
            {hasNotification && (
              // mm:I2167:9091;186:2101;186:2089
              <span className="absolute right-[9px] top-[9px] h-2 w-2 rounded-full bg-alert" />
            )}
          </button>
        )}

        {/* mm:I2167:9091;186:1696 — Language */}
        <LocaleSwitcher locale={locale} />

        {isHome && (
          // mm:I2167:9091;186:1597 — Profile
          <AccountMenu
            isAuthenticated={isAuthenticated}
            onLogout={logout}
            profileHref="/profile"
            loginHref="/login"
            labels={accountLabels}
          />
        )}
      </div>
    </header>
  );
}
