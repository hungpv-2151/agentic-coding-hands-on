import { cookies } from "next/headers";

// Lightweight VN/EN strings for the login screen. Locale is stored in the
// NEXT_LOCALE cookie (default Vietnamese, matching the design).

export type Locale = "vi" | "en";
export const LOCALES: readonly Locale[] = ["vi", "en"] as const;
export const DEFAULT_LOCALE: Locale = "vi";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const loginMessages = {
  vi: {
    title: "ROOT FURTHER",
    subtitle: "Bắt đầu hành trình của bạn cùng SAA 2025.",
    tagline: "Đăng nhập để khám phá!",
    loginWithGoogle: "LOGIN With Google",
    authError: "Đăng nhập không thành công. Vui lòng thử lại.",
    copyright: "Bản quyền thuộc về Sun* © 2025",
    localeLabel: "VN",
  },
  en: {
    title: "ROOT FURTHER",
    subtitle: "Start your journey with SAA 2025.",
    tagline: "Log in to explore!",
    loginWithGoogle: "LOGIN With Google",
    authError: "Login failed. Please try again.",
    copyright: "Copyright © 2025 Sun*",
    localeLabel: "EN",
  },
} as const;

export type LoginMessages = (typeof loginMessages)[Locale];

/** Read the active locale from the NEXT_LOCALE cookie (server-side). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return store.get(LOCALE_COOKIE)?.value === "en" ? "en" : DEFAULT_LOCALE;
}

/** Convenience: return the active locale plus its message bundle. */
export async function getLoginMessages(): Promise<{
  locale: Locale;
  t: LoginMessages;
}> {
  const locale = await getLocale();
  return { locale, t: loginMessages[locale] };
}
