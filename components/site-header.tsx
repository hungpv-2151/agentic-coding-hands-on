import Image from "next/image";
import Link from "next/link";
import { montserrat } from "@/styles/fonts";
import { IconBell } from "./icons";
import { LocaleSwitcher } from "./locale-switcher";
import type { HeaderNavLink } from "@/types/navigation";
import type { Locale } from "@/types/i18n";
import { AccountMenu } from "@/app/(home)/components/account-menu";
import { logout } from "@/app/todo/actions";
import { homeMessages } from "@/utils/i18n";

interface SiteHeaderProps {
  /** "login" = static logo + LocaleSwitcher only. "home" = logo link + nav + LocaleSwitcher + bell + accountSlot. */
  variant: "login" | "home";
  /** Current locale, forwarded to `LocaleSwitcher`. */
  locale: Locale;
  /** Home-only: center nav links. Ignored for "login". */
  navLinks?: HeaderNavLink[];
  /** Home-only: shows the notification-dot on the bell icon. */
  hasNotification?: boolean;
  /** Home-only: consumer-supplied account control (avatar dropdown, etc.). */
  isAuthenticated?: boolean;
}

const DEFAULT_NAV_LINKS: HeaderNavLink[] = [
  { label: "About SAA 2025", href: "/" },
  { label: "Award Information", href: "/awards" },
  { label: "Sun* Kudos", href: "/kudos" },
];

/**
 * Shared top bar for `/login` (Figma "LoginHeader") and `/` (Figma node
 * 2167:9091 "mms_A1_Header"). The language control is `LocaleSwitcher` in
 * both variants — it replaces the old static language button/placeholder.
 */
export function SiteHeader({
  variant,
  locale,
  navLinks = DEFAULT_NAV_LINKS,
  hasNotification = true,
  isAuthenticated,
}: SiteHeaderProps) {
  const t = homeMessages.vi;

  return (
    // mm:2167:9091
    <header
      className={`${montserrat.className} relative z-20 flex w-full items-center justify-between bg-header-home px-6 py-3 sm:px-10 lg:px-36`}
    >
      <div className="flex items-center gap-16">
        {/* mm:I2167:9091;178:1033;178:1030 */}
        <Link href="/" aria-label="Sun* Annual Awards 2025" className="shrink-0">
          <Image src="/home/sun-logo.png" alt="Sun* Annual Awards 2025" width={52} height={48} priority className="h-12 w-auto" />
        </Link>

        {variant !== "login" && (
          <nav className="hidden items-center gap-6 md:flex">
            {navLinks.map((link) => (
              // mm:I2167:9091;186:1579
              <Link
                key={link.href}
                href={link.href}
                className={`px-4 py-4 text-sm font-bold tracking-[0.1px] transition-colors duration-200 ${
                  link.href
                    ? "border-b border-gold text-gold [text-shadow:0_4px_4px_rgba(0,0,0,0.25),0_0_6px_#FAE287]"
                    : "text-white hover:text-gold"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* mm:I2167:9091;186:1696 */}
        <LocaleSwitcher locale={locale} />

        {variant !== "login" && (
          // mm:I2167:9091;186:2101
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

        {variant !== "login" && (
          // mm:I2167:9091;186:1597
          <AccountMenu
            isAuthenticated={isAuthenticated}
            onLogout={logout}
            profileHref="/profile"
            loginHref="/login"
            labels={t.account}
          />
        )}
      </div>
    </header>
  );
}
