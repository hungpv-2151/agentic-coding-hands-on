import { createClient } from "@/utils/supabase/server";
import { homeMessages } from "@/lib/i18n/home-dictionary";
import { getEventAt } from "@/lib/launch";
import { logout } from "@/app/todo/actions";
import { SiteHeader } from "./components/site-header";
import { HeroSection } from "./components/hero-section";
import { RootFurtherContent } from "./components/root-further-content";
import { AwardsSection } from "./components/awards-section";
import { KudosSection } from "./components/kudos-section";
import { SiteFooter } from "./components/site-footer";
import { HeroCountdown } from "./hero-countdown";
import { AccountMenu } from "./components/account-menu";
import { FloatingActionButton } from "./components/floating-action-button";

/**
 * SAA 2025 homepage (`/`, Figma "Homepage SAA" node 2167:9026). Public after
 * launch (the proxy gate opens `/` to everyone once the site is live). This
 * server component supplies the live pieces the presentational shell leaves as
 * seams: the ticking hero countdown (NEXT_PUBLIC_EVENT_AT), the auth-aware
 * account menu, and the floating action button. Editorial/image sections keep
 * their Figma-accurate Vietnamese content.
 */
export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAuthenticated = Boolean(user);

  // Homepage ships Vietnamese-only this iteration. The dictionary carries an EN
  // bundle, but the award titles are VN text baked into images and the "Root
  // Further" editorial has no EN copy, so a clean EN page isn't achievable yet.
  // Pinning to `vi` avoids a mixed-language page when the shared NEXT_LOCALE
  // cookie is set to "en" elsewhere (e.g. /login). Swap to getHomeMessages()
  // once the homepage is fully bilingual.
  const t = homeMessages.vi;
  const eventAt = getEventAt();

  return (
    // mm:2167:9026
    <div className="relative flex min-h-screen w-full flex-col bg-[#00101A]">
      <SiteHeader
        localeLabel={t.localeLabel}
        hasNotification={isAuthenticated}
        accountSlot={
          <AccountMenu
            isAuthenticated={isAuthenticated}
            onLogout={logout}
            profileHref="/profile"
            loginHref="/login"
            labels={t.account}
          />
        }
      />
      <main className="flex flex-1 flex-col">
        <HeroSection
          comingSoonLabel={t.hero.comingSoon}
          countdownSlot={
            <HeroCountdown
              eventAtMs={eventAt?.getTime() ?? null}
              comingSoonLabel={t.hero.comingSoon}
              labels={{ days: t.hero.days, hours: t.hero.hours, minutes: t.hero.minutes, seconds: t.hero.seconds }}
            />
          }
        />
        <RootFurtherContent />
        <AwardsSection />
        <KudosSection />
      </main>
      <SiteFooter />
      <FloatingActionButton labels={t.fab} />
    </div>
  );
}
