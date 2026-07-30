import { createClient } from "@/utils/supabase/server";
import { getAwardsMessages, getHomeMessages } from "@/utils/i18n";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { KudosSection } from "@/components/kudos-section";
import type { SiteNavItem } from "@/components/site-nav";
import { AwardsHero } from "./components/awards-hero";
import { AwardCategoryNav, type AwardCategoryNavItem } from "./components/award-category-nav";
import { AwardCardDetail } from "./components/award-card-detail";

/**
 * "Hệ thống giải thưởng SAA 2025" (`/awards`, Figma "Hệ thống giải" node
 * 313:8436). A public route — it renders for signed-out visitors too, and the
 * account state below only decides which profile glyph the header shows. See
 * `proxy.ts` PUBLIC_ROUTES and plans/260729-1141-awards-page/clarifications.md.
 *
 * Server Component: reads the NEXT_LOCALE cookie and threads the localized
 * bundle into presentational children, so the header's language switch
 * re-renders the whole page. Only the category nav is a Client Component.
 *
 * Each card's root carries `id={slug}`, which the homepage award grid
 * deep-links as `/awards#${slug}` and the nav scroll-spies on.
 */
export default async function AwardsPage() {
  const supabase = await createClient();
  // Guarded deliberately: this route is public, and auth state only decides
  // which profile glyph the header shows. `getUser()` rejects when Supabase is
  // unreachable — which `proxy.ts` already anticipates — and an unguarded
  // rejection here would escape the Server Component and 500 a page that has no
  // business depending on auth being up.
  let user = null;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch (err) {
    console.error("[awards] supabase.auth.getUser failed:", err);
  }
  const isAuthenticated = Boolean(user);

  const { locale, t } = await getAwardsMessages();
  // Header, footer and the Kudos block are site chrome — their copy lives in
  // the home bundle alongside the nav labels, so both loaders are read here.
  const { t: home } = await getHomeMessages();

  const navLinks: SiteNavItem[] = [
    { label: home.nav.about, href: "/" },
    { label: home.nav.awards, href: "/awards" },
    { label: home.nav.kudos, href: "/kudos" },
  ];

  // Nav labels reuse each award's title — one source of truth for the name.
  const navItems: AwardCategoryNavItem[] = t.awards.map((award) => ({
    slug: award.slug,
    label: award.title,
  }));

  return (
    // mm:313:8436
    <div className="relative flex min-h-screen w-full flex-col bg-ink">
      <SiteHeader
        variant="home"
        locale={locale}
        navLinks={navLinks}
        hasNotification={isAuthenticated}
        isAuthenticated={isAuthenticated}
        accountLabels={home.account}
      />

      <main className="flex flex-1 flex-col">
        <AwardsHero caption={t.caption} title={t.heading} />

        {/* mm:313:8458 — sticky category nav beside the stacked award cards. */}
        <div className="mx-auto w-full max-w-[1224px] px-6 pb-30 sm:px-10 lg:px-9">
          <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-20">
            <AwardCategoryNav items={navItems} ariaLabel={t.navAriaLabel} />

            {/* mm:313:8466 */}
            <div className="flex w-full min-w-0 flex-col gap-20 lg:max-w-[853px] lg:flex-1">
              {t.awards.map((award, index) => (
                <AwardCardDetail
                  key={award.slug}
                  award={award}
                  quantityLabel={t.quantityLabel}
                  prizeLabel={t.prizeLabel}
                  prizeSeparatorLabel={t.orSeparator}
                  // The design alternates the ring side down the page, image first.
                  imageSide={index % 2 === 0 ? "left" : "right"}
                  showDivider={index < t.awards.length - 1}
                />
              ))}
            </div>
          </div>
        </div>

        {/* mm:335:12023 */}
        <KudosSection
          eyebrow={home.kudos.label}
          title={home.kudos.title}
          description={`${home.kudos.badge}\n${home.kudos.description}`}
          ctaLabel={home.kudos.detail}
        />
      </main>

      {/* mm:354:4323 */}
      <SiteFooter
        variant="home"
        navLinks={[
          ...navLinks,
          { label: home.nav.generalStandards, href: "/general-standards" },
        ]}
        copyright={home.footer.copyright}
      />
    </div>
  );
}
