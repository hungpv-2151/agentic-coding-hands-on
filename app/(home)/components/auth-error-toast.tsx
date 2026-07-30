"use client";

import { useCallback, useEffect } from "react";
import { Toast } from "@/components/toast";
import { AUTH_ERROR_PARAM } from "@/utils/auth/sunner-domain";

interface AuthErrorToastProps {
  message: string;
  dismissLabel: string;
}

/**
 * Explains why a sign-in attempt dumped the visitor back on the homepage still
 * signed out. Mounted by `app/(home)/page.tsx` only when the callback appended
 * `?auth_error=domain`.
 *
 * The flag arrives as a prop from the server page rather than through
 * `useSearchParams()` — the page already awaits `searchParams`, and reading it
 * again on the client would drag a Suspense boundary in for no gain.
 *
 * The query param is stripped from the address bar on mount via
 * `history.replaceState`, so refreshing or sharing the URL does not resurrect a
 * message about something that happened once. `replaceState` rather than
 * `router.replace` deliberately: this is a cosmetic URL tidy-up, and going
 * through the router would re-render the route for it.
 */
export function AuthErrorToast({ message, dismissLabel }: AuthErrorToastProps) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(AUTH_ERROR_PARAM)) return;

    url.searchParams.delete(AUTH_ERROR_PARAM);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const noop = useCallback(() => {}, []);

  return <Toast message={message} dismissLabel={dismissLabel} tone="error" onDismiss={noop} />;
}
