import { getLocale, type Locale } from "./login-dictionary";

// VN/EN strings for the homepage. Locale resolves from the same NEXT_LOCALE
// cookie the login/prelaunch screens use (default Vietnamese). Section/brand
// names (nav links, DAYS/HOURS/MINUTES, "Sun* Kudos") are English in the design
// and stay identical across locales. The long "Root Further" editorial body is
// VN-only long-form content that lives in the component, not here.

export interface AwardCard {
  slug: string;
  title: string;
  description: string;
}

export const homeMessages = {
  vi: {
    nav: {
      about: "About SAA 2025",
      awards: "Awards Information",
      kudos: "Sun* Kudos",
    },
    localeLabel: "VN",
    hero: {
      title: "ROOT FURTHER",
      comingSoon: "Coming soon",
      days: "DAYS",
      hours: "HOURS",
      minutes: "MINUTES",
      seconds: "SECONDS",
      timeLabel: "Thời gian:",
      timeValue: "26/12/2025",
      placeLabel: "Địa điểm:",
      placeValue: "Âu Cơ Art Center",
      livestream: "Tường thuật trực tiếp qua sóng Livestream",
      aboutAwards: "ABOUT AWARDS",
      aboutKudos: "ABOUT KUDOS",
    },
    awards: {
      caption: "Sun* annual awards 2025",
      title: "Hệ thống giải thưởng",
      subtitle:
        "Các hạng mục sẽ được trao giải theo TOP những người xuất sắc nhất.",
      detail: "Chi tiết",
      cards: [
        { slug: "top-talent", title: "Top Talent", description: "Vinh danh top cá nhân xuất sắc trên mọi phương diện" },
        { slug: "top-project", title: "Top Project", description: "Vinh danh dự án xuất sắc trên mọi phương diện, dự án có doanh thu nổi bật" },
        { slug: "top-project-leader", title: "Top Project Leader", description: "Vinh danh người quản lý truyền cảm hứng và dẫn dắt dự án bứt phá" },
        { slug: "best-manager", title: "Best Manager", description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm" },
        { slug: "signature-2025-creator", title: "Signature 2025 - Creator", description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm" },
        { slug: "mvp", title: "MVP (Most Valuable Person)", description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm" },
      ] as AwardCard[],
    },
    kudos: {
      label: "Phong trào ghi nhận",
      title: "Sun* Kudos",
      badge: "ĐIỂM MỚI CỦA SAA 2025",
      description:
        "Hoạt động ghi nhận và cảm ơn đồng nghiệp - lần đầu tiên được triển khai vào tháng 11/2025, khuyến khích người Sun* chia sẻ những lời ghi nhận, cảm ơn đồng nghiệp trên hệ thống do BTC công bố. Đây sẽ là chất liệu để Hội đồng Heads tham khảo trong quá trình lựa chọn người đạt giải.",
      detail: "Chi tiết",
    },
    footer: {
      copyright: "Bản quyền thuộc về Sun* © 2025",
    },
    account: { profile: "Profile", logout: "Đăng xuất" },
    fab: { rules: "Thể lệ", writeKudos: "Viết KUDOS" },
  },
  en: {
    nav: {
      about: "About SAA 2025",
      awards: "Awards Information",
      kudos: "Sun* Kudos",
    },
    localeLabel: "EN",
    hero: {
      title: "ROOT FURTHER",
      comingSoon: "Coming soon",
      days: "DAYS",
      hours: "HOURS",
      minutes: "MINUTES",
      seconds: "SECONDS",
      timeLabel: "Time:",
      timeValue: "26/12/2025",
      placeLabel: "Venue:",
      placeValue: "Âu Cơ Art Center",
      livestream: "Broadcast live via Livestream",
      aboutAwards: "ABOUT AWARDS",
      aboutKudos: "ABOUT KUDOS",
    },
    awards: {
      caption: "Sun* annual awards 2025",
      title: "Award System",
      subtitle:
        "Categories are awarded to the TOP most outstanding people.",
      detail: "Details",
      cards: [
        { slug: "top-talent", title: "Top Talent", description: "Honoring the top individuals excelling across every dimension" },
        { slug: "top-project", title: "Top Project", description: "Honoring outstanding projects with standout revenue results" },
        { slug: "top-project-leader", title: "Top Project Leader", description: "Honoring inspiring leaders who drive breakthrough projects" },
        { slug: "best-manager", title: "Best Manager", description: "Honoring capable managers who lead their teams well" },
        { slug: "signature-2025-creator", title: "Signature 2025 - Creator", description: "Honoring capable managers who lead their teams well" },
        { slug: "mvp", title: "MVP (Most Valuable Person)", description: "Honoring capable managers who lead their teams well" },
      ] as AwardCard[],
    },
    kudos: {
      label: "Recognition movement",
      title: "Sun* Kudos",
      badge: "NEW IN SAA 2025",
      description:
        "A movement to recognize and thank colleagues — launched for the first time in November 2025, encouraging Sunners to share recognition and thanks on the system announced by the organizers. This becomes reference material for the Heads Council when selecting award recipients.",
      detail: "Details",
    },
    footer: {
      copyright: "Copyright © 2025 Sun*",
    },
    account: { profile: "Profile", logout: "Log out" },
    fab: { rules: "Rules", writeKudos: "Write KUDOS" },
  },
} as const;

export type HomeMessages = (typeof homeMessages)[Locale];

/** Return the active locale plus its homepage message bundle (server-side). */
export async function getHomeMessages(): Promise<{
  locale: Locale;
  t: HomeMessages;
}> {
  const locale = await getLocale();
  return { locale, t: homeMessages[locale] };
}
