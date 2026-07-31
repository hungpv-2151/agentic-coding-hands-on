import { getHomeMessages } from "@/utils/i18n";
import { ComingSoon } from "../../coming-soon";

/**
 * Stub for a single Kudo's detail page (MoMorph screen `QJd9jB9PDt`).
 *
 * The Live Board links here from four places — a card body, "Xem chi tiết", a
 * Spotlight node, and every copied share link. The detail screen itself is out of
 * scope for the Live Board plan, but leaving the route absent would turn all four
 * into 404s. A stub keeps the navigation honest until the real page lands.
 *
 * `params` is a Promise in this Next.js version, so it has to be awaited even
 * though nothing here reads the id yet.
 */
export default async function KudoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await params;
  const { locale, t } = await getHomeMessages();

  return (
    <ComingSoon
      title={t.nav.kudos}
      home={locale === "en" ? "Back to home" : "Về trang chủ"}
    />
  );
}
