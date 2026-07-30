import { cookies } from "next/headers";
import type {
  Locale,
  LoginMessages,
  HomeMessages,
  PrelaunchMessages,
  AwardsMessages,
  NotFoundMessages,
  KudosMessages,
} from "@/types/i18n";

import loginVi from "@/locales/vi/login.json";
import loginEn from "@/locales/en/login.json";
import homeVi from "@/locales/vi/home.json";
import homeEn from "@/locales/en/home.json";
import prelaunchVi from "@/locales/vi/prelaunch.json";
import prelaunchEn from "@/locales/en/prelaunch.json";
import awardsVi from "@/locales/vi/awards.json";
import awardsEn from "@/locales/en/awards.json";
import notFoundVi from "@/locales/vi/not-found.json";
import notFoundEn from "@/locales/en/not-found.json";
import kudosVi from "@/locales/vi/kudos.json";
import kudosEn from "@/locales/en/kudos.json";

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

// TypeScript widens string literals in imported JSON, so the `slug` fields
// arrive as `string` rather than the `AwardSlug` union. Narrowing here — at the
// single boundary — keeps the strong literal type for every consumer instead of
// weakening `AwardDetail` for all of them. The cast's soundness is not taken on
// faith: `awards-locale-parity.test.ts` asserts both bundles carry exactly
// `AWARD_SLUGS`, in order, so a typo in the JSON fails the suite.
export const awardsMessages: Record<Locale, AwardsMessages> = {
  vi: awardsVi as AwardsMessages,
  en: awardsEn as AwardsMessages,
};

export const notFoundMessages: Record<Locale, NotFoundMessages> = {
  vi: notFoundVi,
  en: notFoundEn,
};

export const kudosMessages: Record<Locale, KudosMessages> = {
  vi: kudosVi,
  en: kudosEn,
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

/** Return the active locale plus its awards-page message bundle (server-side). */
export async function getAwardsMessages(): Promise<{
  locale: Locale;
  t: AwardsMessages;
}> {
  const locale = await getLocale();
  return { locale, t: awardsMessages[locale] };
}

/** Return the active locale plus its 404-page message bundle (server-side). */
export async function getNotFoundMessages(): Promise<{
  locale: Locale;
  t: NotFoundMessages;
}> {
  const locale = await getLocale();
  return { locale, t: notFoundMessages[locale] };
}

/** Return the active locale plus its Kudo-modal message bundle (server-side). */
export async function getKudosMessages(): Promise<{
  locale: Locale;
  t: KudosMessages;
}> {
  const locale = await getLocale();
  return { locale, t: kudosMessages[locale] };
}
