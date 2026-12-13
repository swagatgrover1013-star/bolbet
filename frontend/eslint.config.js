import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

/* Lint rules: catch bugs (unused variables, broken hook rules) before they ship. Run: npm run lint */
export default [
  { ignores: ["dist/**", "coverage/**", "node_modules/**"] },
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, __APP_VERSION__: "readonly" }
    },
    settings: { react: { version: "18.3" } },
    plugins: { react, "react-hooks": reactHooks },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs["jsx-runtime"].rules,
      "react/prop-types": "off",                 // no PropTypes in this project
      "react-hooks/rules-of-hooks": "error",     // hooks only at the top level of components/hooks
      "react-hooks/exhaustive-deps": "warn",     // effect dependency arrays must be complete
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrors: "none" }]
    }
  },
  {
    files: ["src/**/*.test.{js,jsx}", "src/test/**"],
    languageOptions: { globals: { ...globals.jest, ...globals.node } }
  },
  {
    files: ["*.config.{js,cjs}", "babel.config.cjs"],
    languageOptions: { globals: { ...globals.node } }
  }
];
