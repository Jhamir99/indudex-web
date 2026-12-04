import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // The @/ and @messages/ aliases of tsconfig.json, resolved by Vite itself.
    tsconfigPaths: true,
    // `import "server-only"` (Next 16 resolves it without the package): tests run server modules as Node does, so it
    // is Next's own empty module here, as on the server.
    alias: {
      "server-only": "next/dist/compiled/server-only/empty.js",
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // next-intl imports `next/navigation` without an extension, which Node's
    // ESM resolver rejects; letting Vite process next-intl resolves it.
    server: { deps: { inline: ["next-intl"] } },
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
