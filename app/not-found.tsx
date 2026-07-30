import Link from "next/link";
import { getNotFoundMessages } from "@/utils/i18n";
import { montserrat } from "@/styles/fonts";

/**
 * Localized 404. Rendered for a `notFound()` call in any segment and for URLs
 * that fall through to the root layout — which is why it is `not-found.tsx`
 * rather than the experimental `global-not-found.tsx`: this app has a single
 * root layout and no top-level dynamic segment, the two cases that convention
 * exists for (see
 * node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md).
 *
 * Note on reach: `proxy.ts` sends a signed-out visitor on an unrecognised path
 * to `/login` before routing gets here, so this page is what a visitor sees on
 * an unknown path *under a public prefix* (`/awards/…`, `/kudos/…`) or on any
 * unknown path once signed in. Broadening that is a routing decision, not a
 * 404 decision.
 *
 * Visual language follows `app/coming-soon.tsx` so the two fallback screens read
 * as one family.
 */
export default async function NotFound() {
  const { t } = await getNotFoundMessages();

  return (
    <main
      className={`${montserrat.className} flex flex-1 flex-col items-center justify-center gap-4 bg-ink px-6 text-center text-white`}
    >
      <p className="text-6xl font-bold leading-none text-gold">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
      <p className="max-w-prose text-white/60">{t.body}</p>
      <Link
        href="/"
        className="mt-2 rounded-full bg-gold-bright px-6 py-2.5 font-medium text-ink transition-opacity hover:opacity-90"
      >
        {t.home}
      </Link>
    </main>
  );
}
