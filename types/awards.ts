// Award data shapes. `AwardCard` is the i18n-carried text-only record (used
// inside the home locale bundle); `AwardCardData` is the fuller shape the
// presentational <AwardCard> component renders (adds image + link fields).

export interface AwardCard {
  /** Stable key, e.g. "top-talent". */
  slug: string;
  title: string;
  description: string;
}

export interface AwardCardData {
  /** Stable key, e.g. "top-talent". */
  id: string;
  title: string;
  description: string;
  /** Stylized award-name graphic (e.g. "award-name-top-talent.png"). */
  nameImageSrc: string;
  nameImageWidth: number;
  nameImageHeight: number;
  href: string;
}
