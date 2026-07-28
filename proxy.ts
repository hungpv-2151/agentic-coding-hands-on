import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LAUNCH_PATH, POST_LAUNCH_PATH, getLaunchStatus } from "@/utils/launch";

// Next.js 16 renamed `middleware` → `proxy`. This runs on the Node.js runtime.
// It refreshes the Supabase session on every navigation and enforces the gate:
//   - Before the site opens (NEXT_PUBLIC_LAUNCH_AT in the future), /prelaunch
//     blocks the ENTIRE site for everyone — authenticated or not. Every other
//     route redirects to /prelaunch; /login is not reachable yet.
//   - After it opens, /prelaunch retires to the homepage. The homepage and its
//     public stubs render for everyone; /login is reachable; all other routes
//     require a session. See plans/260722-1418-homepage-saa.

// The login screen. Reachable only after the site opens.
const AUTH_ROUTES = ["/login"];
// Routes anyone may view once the site is open (no session required).
const PUBLIC_ROUTES = ["/", "/awards", "/kudos"];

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
  const isPublic = matchesRoute(pathname, PUBLIC_ROUTES);
  const status = getLaunchStatus();

  // Before the site opens ("before"/"unset"): /prelaunch blocks the whole site
  // for everyone. Only /prelaunch renders ("unset" → its 403 fallback); every
  // other route — including / and /login — bounces to the countdown.
  if (status !== "after") {
    if (isPrelaunch) return supabaseResponse;
    return redirectPreservingCookies(request, LAUNCH_PATH, supabaseResponse);
  }

  // Site is open. The countdown page is retired → homepage.
  if (isPrelaunch) {
    return redirectPreservingCookies(request, POST_LAUNCH_PATH, supabaseResponse);
  }

  // A signed-in user has no reason to sit on /login → send them home.
  if (user && isAuthRoute) {
    return redirectPreservingCookies(request, POST_LAUNCH_PATH, supabaseResponse);
  }

  // Public routes (homepage + public stubs) and /login render for everyone.
  if (isPublic || isAuthRoute) {
    return supabaseResponse;
  }

  // Everything else is protected: no session → /login.
  if (!user) {
    return redirectPreservingCookies(request, "/login", supabaseResponse);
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
