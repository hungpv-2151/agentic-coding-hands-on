import { createClient } from "@/utils/supabase/server";
import { getHomeMessages, getKudosMessages } from "@/utils/i18n";
import { getEventAt } from "@/utils/launch";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { SiteNavItem } from "@/components/site-nav";
import { HeroSection } from "./components/hero-section";
import { RootFurtherContent } from "./components/root-further-content";
import { AwardsSection } from "./components/awards-section";
import { KudosSection } from "@/components/kudos-section";
import { HeroCountdown } from "./hero-countdown";
import { HomeFloatingActions } from "./components/home-floating-actions";
import { AuthErrorToast } from "./components/auth-error-toast";
import { AUTH_ERROR_DOMAIN, AUTH_ERROR_PARAM } from "@/utils/auth/sunner-domain";

/**
 * SAA 2025 homepage (`/`, Figma "Homepage SAA" node 2167:9026). Public after
 * launch. This server component reads the active locale (NEXT_LOCALE cookie) and
 * threads the localized string bundle through every section, so switching
 * VN⇄EN in the header re-renders the page in that language. Award-name graphics
 * keep their baked-in Vietnamese (no EN raster exists).
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Set by /auth/callback when it refuses a non-Sun* address. The visitor
  // arrives here signed out with no other explanation for the bounce.
  const domainRejected =
    (await searchParams)[AUTH_ERROR_PARAM] === AUTH_ERROR_DOMAIN;

  const supabase = await createClient();
  // Public route: auth state only picks the header's profile glyph, so an auth
  // outage must not take the landing page down. Mirrors `app/awards/page.tsx`
  // and the same fail-open reasoning already written into `proxy.ts`.
  let user = null;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch (err) {
    console.error("[home] supabase.auth.getUser failed:", err);
  }
  const isAuthenticated = Boolean(user);

  const { locale, t } = await getHomeMessages();
  const { t: kudosCopy } = await getKudosMessages();
  const eventAt = getEventAt();

  const navLinks: SiteNavItem[] = [
    { label: t.nav.about, href: "/" },
    { label: t.nav.awards, href: "/awards" },
    { label: t.nav.kudos, href: "/kudos" },
  ];

  return (
    // mm:2167:9026
    <div className="relative flex min-h-screen w-full flex-col bg-ink">
      <SiteHeader
        variant="home"
        locale={locale}
        navLinks={navLinks}
        hasNotification={isAuthenticated}
        isAuthenticated={isAuthenticated}
        accountLabels={t.account}
      />
      <main className="flex flex-1 flex-col">
        <HeroSection
          comingSoonLabel={t.hero.comingSoon}
          eventInfo={{
            dateLabel: `${t.hero.timeLabel} `,
            date: t.hero.timeValue,
            locationLabel: t.hero.placeLabel,
            location: t.hero.placeValue,
            livestreamNote: t.hero.livestream,
          }}
          aboutAwardsLabel={t.hero.aboutAwards}
          aboutKudosLabel={t.hero.aboutKudos}
          countdownSlot={
            <HeroCountdown
              eventAtMs={eventAt?.getTime() ?? null}
              comingSoonLabel={t.hero.comingSoon}
              labels={{ days: t.hero.days, hours: t.hero.hours, minutes: t.hero.minutes, seconds: t.hero.seconds }}
            />
          }
        />
        <RootFurtherContent
          paragraphOne={t.rootFurther.paragraphOne}
          quote={t.rootFurther.quote}
          paragraphTwo={t.rootFurther.paragraphTwo}
        />
        <AwardsSection
          caption={t.awards.caption}
          title={t.awards.title}
          detail={t.awards.detail}
          cards={t.awards.cards}
        />
        <KudosSection
          eyebrow={t.kudos.label}
          title={t.kudos.title}
          description={`${t.kudos.badge}\n${t.kudos.description}`}
          ctaLabel={t.kudos.detail}
        />
      </main>
      <SiteFooter
        variant="home"
        navLinks={[
          ...navLinks,
          { label: t.nav.generalStandards, href: "/general-standards" },
        ]}
        copyright={t.footer.copyright}
      />
      {domainRejected && (
        <AuthErrorToast
          message={t.authError.domainOnly}
          dismissLabel={t.authError.dismiss}
        />
      )}

      <HomeFloatingActions
        fabLabels={t.fab}
        rulesContent={t.rules}
        kudosMessages={kudosCopy}
        isAuthenticated={isAuthenticated}
      />
    </div>
  );
}
