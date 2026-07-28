import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getHomeMessages } from "@/utils/i18n";
import { ComingSoon } from "../coming-soon";

// Auth-required stub for the Profile page (opened from the header account menu).
// The proxy guards this route; we re-check the session here as defense in depth.
// Full page is out of scope — see the plan.
export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { locale, t } = await getHomeMessages();
  return (
    <ComingSoon
      title={t.account.profile}
      home={locale === "en" ? "Back to home" : "Về trang chủ"}
    />
  );
}
