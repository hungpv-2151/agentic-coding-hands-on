"use server";

import { cookies } from "next/headers";
import type { Locale } from "@/types/i18n";
import { LOCALE_COOKIE } from "@/utils/i18n";

/** Persist the UI locale in the NEXT_LOCALE cookie. */
export async function setLocale(locale: Locale) {
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
