import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import {
  getHomeMessages,
  getKudosBoardMessages,
  getKudosMessages,
  getProfileMessages,
} from "@/utils/i18n";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { SiteNavItem } from "@/components/site-nav";
import { getProfileTarget } from "@/utils/profile/profile-target";
import { getProfileView } from "@/utils/profile/profile-view";
import { getProfileFeedPage } from "@/utils/profile/profile-feed";
import { ProfileScreen } from "./profile-screen";

/**
 * "Profile bản thân" (`/profile`, MoMorph screen `3FoIx6ALVb`, Figma node
 * `362:5037`).
 *
 * ONE ROUTE, TWO FACES. No `?id` renders the signed-in viewer; `?id={profileId}`
 * renders another Sunner — which is where the board's own links already point
 * (`app/kudos/use-board-interactions.ts` → `openProfile`). The difference is carried
 * entirely by `ProfileView.stats` being `null` for anyone else, so the distinction is
 * decided here, once, and never re-derived downstream.
 *
 * A PRIVATE route, unlike `/kudos` — absent from `PUBLIC_ROUTES` in `proxy.ts`, which
 * redirects a signed-out visitor to `/login` before this function runs. The session
 * re-check below is defense in depth, kept from the stub this replaced: it is the
 * thing that still holds if the proxy's route list is ever edited.
 *
 * Server Component: every read happens here and the results are threaded into
 * `ProfileScreen`, which owns only what needs a browser.
 *
 * ON RENDERING MODE: dynamic by mechanism, not by declaration — `getLocale()` reads
 * `cookies()` and the target `await`s `searchParams`, either of which opts a route out
 * of static rendering on its own. That matters beyond freshness here, exactly as it
 * does on `/kudos`: the cards carry TTL-bounded signed image URLs, and a cached HTML
 * payload would eventually serve expired ones. `export const dynamic` is deliberately
 * not used — this Next.js version removes that option once Cache Components is
 * enabled, so relying on it would be a hidden dependency on that feature staying off.
 */
export default async function ProfilePage({
  searchParams,
}: {
  // A Promise in this Next.js version — verified against
  // `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`.
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // `null` covers a malformed `?id`, an unknown one, and a session with no roster row.
  // All three are a 404 — never a 500, which is what an unvalidated id reaching a
  // `uuid` column would produce.
  const target = await getProfileTarget(params);
  if (!target) {
    notFound();
  }

  const [view, feed, { locale, t }, { t: home }, { t: board }, { t: kudosModal }] =
    await Promise.all([
      getProfileView(target),
      // Received first, for both faces of the route (spec C.3 / clarifications.md).
      getProfileFeedPage({ profileId: target.profileId, direction: "received" }),
      getProfileMessages(),
      // Header, footer and the compose modal are shared chrome; the cards read the
      // board's bundle because the cards ARE the board's.
      getHomeMessages(),
      getKudosBoardMessages(),
      getKudosMessages(),
    ]);

  // The profile row vanished between the existence check and this read — a deletion
  // mid-request. Still a 404 rather than a half-rendered page.
  if (!view) {
    notFound();
  }

  const navLinks: SiteNavItem[] = [
    { label: home.nav.about, href: "/" },
    { label: home.nav.awards, href: "/awards" },
    { label: home.nav.kudos, href: "/kudos" },
  ];

  return (
    // mm:362:5037
    <div className="relative flex min-h-screen w-full flex-col bg-ink">
      <SiteHeader
        variant="home"
        locale={locale}
        navLinks={navLinks}
        hasNotification
        isAuthenticated
        accountLabels={home.account}
      />

      <main className="flex flex-1 flex-col">
        <ProfileScreen
          t={t}
          card={board.card}
          view={view}
          initialFeed={feed.items}
          initialCursor={feed.nextCursor}
          kudosModalMessages={kudosModal}
        />
      </main>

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
