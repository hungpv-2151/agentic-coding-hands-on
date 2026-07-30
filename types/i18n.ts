import type { AwardCard, AwardDetail } from "./awards";
import type { RulesPanelContent } from "./rules";

// Core i18n shapes. String tables themselves live in
// locales/{vi,en}/{login,home,prelaunch,awards}.json — these types describe
// their shape so `utils/i18n.ts` loaders stay literal-safe.

export type Locale = "vi" | "en";

/**
 * Copy for the "Viết Kudo" modal (MoMorph screen `ihQ26W78P2`).
 *
 * `errors` is keyed by the error keys `utils/kudos/validate-kudo-input.ts` and
 * the Server Action return — the server answers with a key, not a sentence, so
 * it never needs to know the caller's locale.
 */
export interface KudosMessages {
  modalTitle: string;
  recipient: {
    label: string;
    placeholder: string;
    noResults: string;
    searching: string;
  };
  title: {
    label: string;
    placeholder: string;
    hintExample: string;
    hintUsage: string;
  };
  editor: {
    placeholder: string;
    mentionHint: string;
    communityStandards: string;
    bold: string;
    italic: string;
    strike: string;
    orderedList: string;
    link: string;
    quote: string;
    linkPrompt: string;
    linkInvalid: string;
  };
  hashtags: {
    label: string;
    addButton: string;
    max: string;
    remove: string;
    placeholder: string;
  };
  images: {
    label: string;
    addButton: string;
    max: string;
    remove: string;
  };
  anonymous: {
    label: string;
    namePlaceholder: string;
    nameFallback: string;
  };
  actions: {
    cancel: string;
    submit: string;
    submitting: string;
  };
  errors: Record<string, string>;
}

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
  /** Shown as a toast when the OAuth callback turns a non-Sunner away. */
  authError: {
    domainOnly: string;
    dismiss: string;
  };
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

/** String table for the `/awards` page ("Hệ thống giải thưởng SAA 2025"). */
export interface AwardsMessages {
  /** Small muted line above the heading, e.g. "Sun* Annual Awards 2025". */
  caption: string;
  heading: string;
  /** Label preceding the award count, e.g. "Số lượng giải thưởng:". */
  quantityLabel: string;
  /** Label preceding the prize money, e.g. "Giá trị giải thưởng:". */
  prizeLabel: string;
  /** Accessible name for the sticky category-nav landmark. */
  navAriaLabel: string;
  /** Separator shown between an award's two prize tiers ("Hoặc" / "Or"). */
  orSeparator: string;
  /** The six awards, in design order. Nav labels reuse each `title`. */
  awards: AwardDetail[];
}

/** String table for the shared 404 page (`app/not-found.tsx`). */
export interface NotFoundMessages {
  title: string;
  body: string;
  /** Label on the back-to-homepage link. */
  home: string;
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
