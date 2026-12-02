import { readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// The feature-first boundaries of AGENTS.md ("Features"), checked: a feature
// imports nothing from another feature, and src/shared imports no feature and
// no route. One zone per folder of src/features, so a new feature is covered.
const features = readdirSync("src/features", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const boundaries = {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "import/no-restricted-paths": [
      "error",
      {
        zones: [
          ...features.map((feature) => ({
            target: `./src/features/${feature}`,
            from: "./src/features",
            // Its own files, and another feature's public entry (index.ts) only (the owner, 2026-12-02).
            except: [
              `./${feature}`,
              ...features
                .filter((other) => other !== feature)
                .map((other) => `./${other}/index.ts`),
            ],
            message:
              "A feature imports another feature only through its index.ts, never its inner files (AGENTS.md, Features).",
          })),
          {
            target: "./src/shared",
            from: ["./src/features", "./src/app"],
            message: "src/shared is used by features; it imports none.",
          },
          {
            target: "./src/features",
            from: "./src/app",
            message: "Routes import features, not the other way round.",
          },
        ],
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  boundaries,
  // Turns off ESLint rules that conflict with Prettier; keep it last.
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
