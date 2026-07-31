import type { NextConfig } from "next";

/**
 * Google account avatar hosts, listed EXACTLY rather than by wildcard.
 *
 * Google serves profile pictures from a small set of `lh*` shards and returns
 * whichever one it likes in the OAuth `picture` claim, so pinning only `lh3` would
 * leave a shard change to break every avatar in the app at once.
 *
 * WHY NOT `*.googleusercontent.com`: it is not the narrowing it appears to be. Next
 * matches `hostname` with `picomatch.makeRe(pattern.hostname)` and passes no separator
 * option (`node_modules/next/dist/shared/lib/match-remote-pattern.js`), and picomatch
 * treats `.` as an ordinary character — so `*` spans dots and that pattern also admits
 * `anything.you.like.googleusercontent.com`. Verified: it let `a.b.googleusercontent.com`
 * through to a fetch. `googleusercontent.com` also fronts arbitrary user-uploaded
 * content, so admitting the whole domain would point the image optimizer at
 * attacker-chooseable URLs. Exact hostnames match literally and avoid all of that.
 */
const GOOGLE_AVATAR_HOSTS = [
  "lh1.googleusercontent.com",
  "lh2.googleusercontent.com",
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
] as const;

const nextConfig: NextConfig = {
  images: {
    /**
     * `next/image` refuses any external host not listed here, so without this every
     * signed-in Sunner's avatar throws "Invalid src prop … hostname
     * lh3.googleusercontent.com is not configured". That is not an edge case: sign-in
     * is Google-only, and the auth trigger copies Google's `picture` claim into
     * `public.profiles.avatar_url` (see
     * `supabase/migrations/20260730085300_create_profiles_and_auth_trigger.sql`), so
     * essentially every profile that has ever signed in carries one of these URLs.
     * Four surfaces render it and all four fail together — the profile hero, the Kudo
     * card person, the highlight carousel, and the sidebar leaderboard.
     *
     * `search: ""` forbids a query string. Google's avatar URLs carry their sizing in
     * the PATH (`…/ACg8ocJ…=s96-c`), never a query, so this costs nothing and stops the
     * optimizer being pointed at arbitrary parameterised URLs on an allowed host.
     */
    remotePatterns: GOOGLE_AVATAR_HOSTS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
      port: "",
      search: "",
    })),
  },
};

export default nextConfig;
