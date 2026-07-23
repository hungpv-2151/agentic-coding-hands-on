import { getHomeMessages } from "@/lib/i18n/home-dictionary";
import { ComingSoon } from "../coming-soon";

// Public stub for "Awards Information" (linked from the homepage nav, CTA, and
// award cards). Full page is out of scope — see the plan.
export default async function AwardsPage() {
  const { locale, t } = await getHomeMessages();
  return (
    <ComingSoon
      title={t.nav.awards}
      home={locale === "en" ? "Back to home" : "Về trang chủ"}
    />
  );
}
