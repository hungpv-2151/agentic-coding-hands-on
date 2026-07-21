import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LAUNCH_PATH, POST_LAUNCH_PATH, getLaunchStatus } from "@/lib/launch";

// Next.js 16 renamed `middleware` → `proxy`. This runs on the Node.js runtime.
// It refreshes the Supabase session on every navigation and enforces the
// pre-launch gate: before the event starts, signed-in users are confined to
// the countdown page; once it starts, the countdown is retired.

const AUTH_ROUTES = ["/login"];

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: getUser() must run to refresh tokens; do not add logic between
  // client creation and this call. If Supabase is unreachable we treat the
  // user as unauthenticated — fail *closed* for protected routes (they redirect
  // to /login), public routes still render.
  let user = null;
  try {
    ({
      data: { user },
    } = await supabase.auth.getUser());
  } catch (err) {
    console.error("[proxy] supabase.auth.getUser failed:", err);
    user = null;
  }

  const { pathname } = request.nextUrl;
  const isAuthRoute = matchesRoute(pathname, AUTH_ROUTES);
  const isPrelaunch = matchesRoute(pathname, [LAUNCH_PATH]);

  // Signed out: only the login screen is reachable; everything else → /login.
  if (!user) {
    if (isAuthRoute) return supabaseResponse;
    return redirectPreservingCookies(request, "/login", supabaseResponse);
  }

  // Signed in below. The launch gate decides where they may go.
  const status = getLaunchStatus();

  if (status === "after") {
    // Event is live: the countdown page is retired and login bounces to the
    // app. All other routes render normally.
    if (isPrelaunch || isAuthRoute) {
      return redirectPreservingCookies(request, POST_LAUNCH_PATH, supabaseResponse);
    }
    return supabaseResponse;
  }

  // status "before" or "unset": confine the user to the countdown page.
  // ("unset" → the page itself renders the 403 configuration fallback.)
  if (!isPrelaunch) {
    return redirectPreservingCookies(request, LAUNCH_PATH, supabaseResponse);
  }
  return supabaseResponse;
}

// Segment-safe route match: "/todo" matches "/todo" and "/todo/x" but not
// "/todos". Prevents future sibling routes being misclassified.
function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (r) => pathname === r || pathname.startsWith(`${r}/`),
  );
}

// Carry any refreshed session cookies onto the redirect response so the
// session is not lost when we redirect.
function redirectPreservingCookies(
  request: NextRequest,
  pathname: string,
  from: NextResponse,
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  const response = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export const config = {
  matcher: [
    // Run on all routes except static assets, image optimizer, favicon, and
    // the OAuth callback (which sets cookies + redirects on its own).
    "/((?!_next/static|_next/image|favicon.ico|auth/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
