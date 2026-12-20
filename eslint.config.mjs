import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";

export default defineConfig([
  globalIgnores(["dist/**", ".next/**"]),
  js.configs.recommended,
  {
    files: ["concept/identity/*.{js,mjs}"],
    languageOptions: { globals: globals.browser },
  },
  {
    // The homepage loads views.js before the timeline script.
    files: ["concept/identity/channels.js"],
    languageOptions: { globals: { CNViews: "readonly" } },
  },
  {
    files: ["scripts/*.mjs"],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    // Playwright evaluates the résumé preparation code in Chromium.
    files: ["scripts/build-identity.mjs"],
    languageOptions: { globals: { document: "readonly" } },
  },
]);
