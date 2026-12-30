import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The secret key opens everything, so only the daily job may use it.
  {
    files: ["src/**"],
    ignores: ["src/app/api/daily/route.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: ["**/supabase/admin"], message: "Only the daily job may use the secret key." }] }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "public/sw.js",
    "next-env.d.ts",
    // The approved mockups are reference only.
    "design/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
