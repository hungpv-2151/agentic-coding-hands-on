import { cookies } from "next/headers";
import type {
  Locale,
  LoginMessages,
  HomeMessages,
  PrelaunchMessages,
} from "@/types/i18n";

import loginVi from "@/locales/vi/login.json";
import loginEn from "@/locales/en/login.json";
import homeVi from "@/locales/vi/home.json";
import homeEn from "@/locales/en/home.json";
import prelaunchVi from "@/locales/vi/prelaunch.json";
import prelaunchEn from "@/locales/en/prelaunch.json";

// Locale is stored in the NEXT_LOCALE cookie (default Vietnamese, matching
// the design). String tables live in locales/{vi,en}/*.json; this module
// just loads and types them.

export const LOCALES: readonly Locale[] = ["vi", "en"] as const;
export const DEFAULT_LOCALE: Locale = "vi";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const loginMessages: Record<Locale, LoginMessages> = {
  vi: loginVi,
  en: loginEn,
};

export const homeMessages: Record<Locale, HomeMessages> = {
  vi: homeVi,
  en: homeEn,
};

export const prelaunchMessages: Record<Locale, PrelaunchMessages> = {
  vi: prelaunchVi,
  en: prelaunchEn,
};

/** Read the active locale from the NEXT_LOCALE cookie (server-side). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return store.get(LOCALE_COOKIE)?.value === "en" ? "en" : DEFAULT_LOCALE;
}

/** Return the active locale plus its login message bundle (server-side). */
export async function getLoginMessages(): Promise<{
  locale: Locale;
  t: LoginMessages;
}> {
  const locale = await getLocale();
  return { locale, t: loginMessages[locale] };
}

/** Return the active locale plus its homepage message bundle (server-side). */
export async function getHomeMessages(): Promise<{
  locale: Locale;
  t: HomeMessages;
}> {
  const locale = await getLocale();
  return { locale, t: homeMessages[locale] };
}

/** Return the active locale plus its pre-launch message bundle (server-side). */
export async function getPrelaunchMessages(): Promise<{
  locale: Locale;
  t: PrelaunchMessages;
}> {
  const locale = await getLocale();
  return { locale, t: prelaunchMessages[locale] };
}
