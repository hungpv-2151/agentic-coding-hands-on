import Image from "next/image";
import { LocaleSwitcher } from "../locale-switcher";
import type { Locale } from "@/lib/i18n/login-dictionary";

/**
 * Top bar: Sun* Annual Awards 2025 logo (non-interactive, left) and the
 * VN/EN language selector (right). Server component — LocaleSwitcher wires the
 * selector to the NEXT_LOCALE cookie action on the client.
 */
export function LoginHeader({ locale }: { locale: Locale }) {
  return (
    <header className="relative z-10 flex w-full items-center justify-between bg-[rgba(11,15,18,0.8)] px-6 py-3 sm:px-10 lg:px-[144px]">
      <Image
        src="/login/sun-logo.png"
        alt="Sun* Annual Awards 2025"
        width={52}
        height={48}
        priority
        className="h-10 w-auto sm:h-12"
      />
      <LocaleSwitcher locale={locale} />
    </header>
  );
}
