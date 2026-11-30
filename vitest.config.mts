import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The @/ and @messages/ aliases of tsconfig.json, resolved by Vite itself.
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // next-intl imports `next/navigation` without an extension, which Node's
    // ESM resolver rejects; letting Vite process next-intl resolves it.
    server: { deps: { inline: ["next-intl"] } },
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
