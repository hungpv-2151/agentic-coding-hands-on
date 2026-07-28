"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LanguageSelector } from "./language-selector";
import { setLocale } from "@/utils/locale-actions";
import type { Locale } from "@/types/i18n";

/**
 * Wires the presentational LanguageSelector to the NEXT_LOCALE cookie action,
 * then refreshes the route so server-rendered strings pick up the new locale.
 */
export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  return (
    <LanguageSelector
      locale={locale}
      onChange={(next) => {
        if (next === locale) return;
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        });
      }}
    />
  );
}
