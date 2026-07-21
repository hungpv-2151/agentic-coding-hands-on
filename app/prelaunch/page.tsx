import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getLaunchAt, getLaunchStatus, POST_LAUNCH_PATH } from "@/lib/launch";
import { getPrelaunchMessages } from "@/lib/i18n/prelaunch-dictionary";
import { Countdown } from "./countdown";

/**
 * /prelaunch — countdown gate shown while the configured launch instant is
 * still in the future. Requires an authenticated session, same as /todo.
 *
 * - "after"  → the event already started, retire this route in favor of /todo.
 * - "unset"  → NEXT_PUBLIC_LAUNCH_AT missing/unparseable; per clarifications.md
 *              there is no bespoke design for this state (MoMorph 403 screen
 *              T3e_iS9PCL has no specs yet), so it renders a plain fallback.
 * - "before" → render the countdown screen.
 */
export default async function PrelaunchPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { t } = await getPrelaunchMessages();
  const status = getLaunchStatus();

  if (status === "after") {
    redirect(POST_LAUNCH_PATH);
  }

  const launchAt = getLaunchAt();

  // status === "before" implies getLaunchAt() is non-null per lib/launch.ts's
  // contract, but a config value can change between the two calls above, so
  // guard defensively instead of trusting that invariant with a `!` assertion.
  if (status === "unset" || !launchAt) {
    return <ForbiddenFallback title={t.forbiddenTitle} body={t.forbiddenBody} />;
  }

  return (
    <Countdown
      launchAtMs={launchAt.getTime()}
      title={t.countdownTitle}
      daysLabel={t.days}
      hoursLabel={t.hours}
      minutesLabel={t.minutes}
      secondsLabel={t.seconds}
    />
  );
}

/** Plain, minimal 403 — no bespoke design exists for this state (see clarifications.md). */
function ForbiddenFallback({ title, body }: { title: string; body: string }) {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-3 bg-[#00101A] px-6 text-center text-white">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-white/70">{body}</p>
    </main>
  );
}
