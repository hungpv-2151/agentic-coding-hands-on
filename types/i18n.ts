import type { AwardCard } from "./awards";
import type { RulesPanelContent } from "./rules";

// Core i18n shapes. String tables themselves live in
// locales/{vi,en}/{login,home,prelaunch}.json — these types describe their
// shape so `utils/i18n.ts` loaders stay literal-safe.

export type Locale = "vi" | "en";

export interface LoginMessages {
  title: string;
  subtitle: string;
  tagline: string;
  loginWithGoogle: string;
  authError: string;
  copyright: string;
  localeLabel: string;
}

export interface HomeMessages {
  nav: {
    about: string;
    awards: string;
    kudos: string;
    generalStandards: string;
  };
  localeLabel: string;
  hero: {
    title: string;
    comingSoon: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    timeLabel: string;
    timeValue: string;
    placeLabel: string;
    placeValue: string;
    livestream: string;
    aboutAwards: string;
    aboutKudos: string;
  };
  awards: {
    caption: string;
    title: string;
    subtitle: string;
    detail: string;
    cards: AwardCard[];
  };
  kudos: {
    label: string;
    title: string;
    badge: string;
    description: string;
    detail: string;
  };
  rootFurther: {
    paragraphOne: string;
    quote: string;
    paragraphTwo: string;
  };
  footer: {
    copyright: string;
  };
  account: {
    profile: string;
    logout: string;
  };
  fab: {
    rules: string;
    writeKudos: string;
  };
  rules: RulesPanelContent;
}

export interface PrelaunchMessages {
  countdownTitle: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  forbiddenTitle: string;
  forbiddenBody: string;
}
