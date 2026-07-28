import { getHomeMessages } from "@/utils/i18n";
import { ComingSoon } from "../coming-soon";

// Public stub for the "Sun* Kudos" detail page (linked from the homepage nav,
// CTA, and Kudos section). Full page is out of scope — see the plan.
export default async function KudosPage() {
  const { locale, t } = await getHomeMessages();
  return (
    <ComingSoon
      title={t.nav.kudos}
      home={locale === "en" ? "Back to home" : "Về trang chủ"}
    />
  );
}
