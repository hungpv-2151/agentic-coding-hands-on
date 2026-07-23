// Shared nav-link shapes for the header/footer (site-header.tsx,
// site-footer.tsx, and their future shared component/ home).

export interface HeaderNavLink {
  label: string;
  href: string;
  /** Selected/current-page state — gold text + underline + glow. */
  active?: boolean;
}

export interface FooterNavLink {
  label: string;
  href: string;
  /** Highlighted pill background — Figma shows "Award Information" this way. */
  highlighted?: boolean;
}
