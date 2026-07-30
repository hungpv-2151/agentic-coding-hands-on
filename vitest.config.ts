import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    // Scope to this project's own source. Without it Vitest also sweeps
    // `.claude/hooks/**` — the agent kit's internal Node test scripts, which
    // are not part of this app and fail under the jsdom/React setup above.
    include: ["{app,components,utils,types,styles}/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", ".claude/**", "supabase/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
      // `server-only` throws on import from a Client Component. Next.js never
      // actually loads that chain in the browser — a `"use server"` module is
      // replaced by an action reference at build time — but Vitest has no such
      // transform, so rendering a client component that imports a Server Action
      // pulls the real server module in and the guard fires.
      //
      // Aliasing it to the package's own no-op build keeps the guard meaningful
      // where it matters (the real bundler) without making it impossible to
      // render a component under test. Tests that need the actions themselves
      // mock them explicitly.
      "server-only": path.resolve(__dirname, "./node_modules/server-only/empty.js"),
    },
  },
});
