import { createClient } from "@/utils/supabase/server";
import { getHomeMessages, getKudosBoardMessages, getKudosMessages } from "@/utils/i18n";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { SiteNavItem } from "@/components/site-nav";
import { getBoardFeed, getHighlightKudos } from "@/utils/kudos/board-feed";
import { getBoardFilterOptions, readBoardFilters } from "@/utils/kudos/board-filters";
import { getSpotlightData } from "@/utils/kudos/board-spotlight";
import { getBoardStats, getRecentPrizeRecipients } from "@/utils/kudos/board-stats";
import { KudosBoard } from "./kudos-board";

/**
 * "Sun* Kudos - Live board" (`/kudos`, MoMorph screen `MaZUn5xHXZ`,
 * Figma node 2940:13431).
 *
 * A PUBLIC route — listed in `proxy.ts` PUBLIC_ROUTES, and readable by signed-out
 * visitors by design (MoMorph test case 71b3ef43; the decision and its schema
 * consequences are recorded in
 * plans/260730-1211-kudos-live-board/clarifications.md). Signing in adds hearts,
 * the compose modal and the personal sidebar numbers — nothing else.
 *
 * Server Component: every read happens here and the results are threaded into
 * `KudosBoard`, which owns only what needs a browser. Filters arrive as search
 * params rather than client state, so changing one re-runs this function and the
 * database recomputes "top 5 by hearts" rather than the client re-sorting a stale
 * page.
 *
 * ON RENDERING MODE: this page is dynamic by mechanism, not by declaration.
 * `getLocale()` reads `cookies()` and the filters `await searchParams`, both of
 * which opt a route out of static rendering on their own. That matters here beyond
 * freshness — the cards carry TTL-bounded signed image URLs (see
 * `utils/kudos/signed-image-urls.ts`), and a cached HTML payload would eventually
 * serve expired ones. `export const dynamic = 'force-dynamic'` was considered and
 * left out deliberately: this Next.js version removes that option once Cache
 * Components is enabled, so relying on it would be a hidden dependency on that
 * feature staying off.
 */
export default async function KudosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const filters = readBoardFilters(params);

  const supabase = await createClient();

  // Guarded deliberately, matching `/awards`: this route is public, and auth state
  // only decides which profile glyph the header shows and whether hearts are
  // enabled. `getUser()` rejects when Supabase is unreachable, and an unguarded
  // rejection here would 500 a page that must still render for a signed-out reader.
  let user = null;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch (err) {
    console.error("[kudos] supabase.auth.getUser failed:", err);
  }
  const isAuthenticated = Boolean(user);

  const { locale, t } = await getKudosBoardMessages();
  // Header, footer and the compose modal are shared chrome — their copy lives in
  // the home and kudos bundles respectively.
  const [{ t: home }, { t: kudosModal }] = await Promise.all([
    getHomeMessages(),
    getKudosMessages(),
  ]);

  // Every section reads independently, so they go out together rather than in
  // sequence. One slow section should not delay the other four.
  const [filterOptions, highlights, spotlight, feed, stats, recentPrizes] =
    await Promise.all([
      getBoardFilterOptions(),
      getHighlightKudos({ filters }),
      getSpotlightData(filters),
      getBoardFeed({ filters }),
      getBoardStats(),
      getRecentPrizeRecipients(),
    ]);

  const navLinks: SiteNavItem[] = [
    { label: home.nav.about, href: "/" },
    { label: home.nav.awards, href: "/awards" },
    { label: home.nav.kudos, href: "/kudos" },
  ];

  return (
    // mm:2940:13431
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
        <KudosBoard
          t={t}
          filters={filters}
          filterOptions={filterOptions}
          highlights={highlights}
          spotlight={spotlight}
          initialFeed={feed.items}
          initialCursor={feed.nextCursor}
          stats={stats}
          recentPrizes={recentPrizes}
          isAuthenticated={isAuthenticated}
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
