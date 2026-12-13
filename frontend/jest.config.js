/** Jest configuration (unit, integration and UI tests). Run: npm test */
export default {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/src/test/setupTests.js"],
  transform: { "^.+\\.[jt]sx?$": "babel-jest" },
  moduleNameMapper: {
    "\\.css$": "identity-obj-proxy",                 // CSS imports become empty objects
    "^axios$": "axios/dist/node/axios.cjs"          // axios' browser build is ESM-only
  },
  testMatch: ["<rootDir>/src/**/*.test.{js,jsx}"],
  collectCoverageFrom: [
    "src/**/*.{js,jsx}",
    "!src/main.jsx",
    "!src/test/**",
    "!src/**/*.test.{js,jsx}"
  ],
  coverageReporters: ["text-summary", "text", "lcov"],
  // CI fails if coverage drops below this floor (current: ~54% statements).
  coverageThreshold: {
    global: { statements: 50, branches: 45, functions: 45, lines: 50 }
  },
  clearMocks: true
};
