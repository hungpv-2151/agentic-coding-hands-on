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
    },
  },
});
