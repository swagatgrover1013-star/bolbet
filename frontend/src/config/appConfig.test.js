import { buildConfig, config } from "./appConfig";

describe("buildConfig (environment variables -> settings)", () => {
  test("sensible defaults when nothing is set", () => {
    expect(buildConfig({})).toEqual({
      mode: "development", isProd: false, apiUrl: "/api", pollMs: 15000,
      reduxDevTools: true, appName: "BOLBET", version: "test"
    });
  });

  test("production turns Redux DevTools off by default", () => {
    const c = buildConfig({ MODE: "production" });
    expect(c.isProd).toBe(true);
    expect(c.reduxDevTools).toBe(false);
  });

  test("an explicit VITE_REDUX_DEVTOOLS wins over the mode", () => {
    expect(buildConfig({ MODE: "production", VITE_REDUX_DEVTOOLS: "true" }).reduxDevTools).toBe(true);
    expect(buildConfig({ MODE: "development", VITE_REDUX_DEVTOOLS: "false" }).reduxDevTools).toBe(false);
  });

  test("API URL loses trailing slashes", () => {
    expect(buildConfig({ VITE_API_URL: "https://api.example.com/api/" }).apiUrl).toBe("https://api.example.com/api");
    expect(buildConfig({ VITE_API_URL: "   " }).apiUrl).toBe("/api");
  });

  test("poll interval is a number with a 5 second minimum", () => {
    expect(buildConfig({ VITE_POLL_MS: "30000" }).pollMs).toBe(30000);
    expect(buildConfig({ VITE_POLL_MS: "100" }).pollMs).toBe(5000);
    expect(buildConfig({ VITE_POLL_MS: "abc" }).pollMs).toBe(15000);
  });

  test("the exported config is frozen (cannot be changed at runtime)", () => {
    expect(Object.isFrozen(config)).toBe(true);
    expect(config.mode).toBe("test");
  });
});
