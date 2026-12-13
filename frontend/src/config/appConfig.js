/*
 * Every setting that changes between development and production, in ONE place.
 *
 * Values come from Vite environment variables (files .env.development,
 * .env.production, or the hosting dashboard). Vite only exposes variables that
 * start with VITE_, and it pastes them into the JavaScript bundle at build time,
 * so anyone can read them: never put a secret (password, API key) here.
 */

const DEFAULT_POLL_MS = 15000;
const MIN_POLL_MS = 5000;

/* Pure function so it can be unit-tested with any set of variables. */
export function buildConfig(env = {}) {
  const mode = env.MODE || "development";
  const isProd = mode === "production";

  const apiUrl = (env.VITE_API_URL || "/api").trim().replace(/\/+$/, "") || "/api";

  const poll = Number(env.VITE_POLL_MS);
  const pollMs = Number.isFinite(poll) && poll > 0 ? Math.max(MIN_POLL_MS, poll) : DEFAULT_POLL_MS;

  // Redux DevTools: on in development, off in production unless asked for.
  const reduxDevTools = env.VITE_REDUX_DEVTOOLS != null ? env.VITE_REDUX_DEVTOOLS === "true" : !isProd;

  return {
    mode,
    isProd,
    apiUrl,
    pollMs,
    reduxDevTools,
    appName: env.VITE_APP_NAME || "BOLBET",
    version: typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev"
  };
}

export const config = Object.freeze(buildConfig(import.meta.env));
