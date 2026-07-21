import { getLocale, type Locale } from "./login-dictionary";

// VN/EN strings for the countdown / pre-launch screen. Locale resolves from
// the same NEXT_LOCALE cookie the login screen uses (default Vietnamese).
// The DAYS/HOURS/MINUTES unit labels are uppercase English in the design and
// stay identical across locales.

export const prelaunchMessages = {
  vi: {
    countdownTitle: "Sự kiện sẽ bắt đầu sau",
    days: "DAYS",
    hours: "HOURS",
    minutes: "MINUTES",
    seconds: "SECONDS",
    forbiddenTitle: "403 — Truy cập bị từ chối",
    forbiddenBody:
      "Thời gian sự kiện chưa được cấu hình. Vui lòng liên hệ quản trị viên.",
  },
  en: {
    countdownTitle: "Event starts in",
    days: "DAYS",
    hours: "HOURS",
    minutes: "MINUTES",
    seconds: "SECONDS",
    forbiddenTitle: "403 — Forbidden",
    forbiddenBody:
      "The event time has not been configured. Please contact an administrator.",
  },
} as const;

export type PrelaunchMessages = (typeof prelaunchMessages)[Locale];

/** Return the active locale plus its pre-launch message bundle (server-side). */
export async function getPrelaunchMessages(): Promise<{
  locale: Locale;
  t: PrelaunchMessages;
}> {
  const locale = await getLocale();
  return { locale, t: prelaunchMessages[locale] };
}
