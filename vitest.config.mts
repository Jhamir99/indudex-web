import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // next-intl imports `next/navigation` without an extension, which Node's
    // ESM resolver rejects; letting Vite process next-intl resolves it.
    server: { deps: { inline: ["next-intl"] } },
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
