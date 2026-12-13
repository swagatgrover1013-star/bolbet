# BOLBET — Final Capstone Project

A campus prediction game: students bet made-up "clout" on campus questions ("Will the library wifi survive finals week?").
**Stack:** React 18 + Redux Toolkit + React Router (Vite) · Node.js + Express · MySQL 8.

| | |
|---|---|
| Live site | https://bolbet-three.vercel.app (demo login: `meera` / `Password@123`) |
| Source | https://github.com/swagatgrover1013-star/bolbet |
| Database design (DBMS) | [DBMS_PROJECT.md](DBMS_PROJECT.md) |

This document covers syllabus topics 73–90 and shows where each one lives in the code.

| Topic | Where to look |
|---|---|
| 73–78 Testing basics, Jest + React Testing Library | [§3 Testing](#3-testing) · `frontend/src/**/*.test.js(x)` |
| 73–78 Unit, integration and UI tests | [§3.2](#32-the-three-kinds-of-test) |
| 73–78 Performance: memoization, lazy loading, code splitting | [§4 Performance](#4-performance-optimisation) |
| 79–84 Understanding re-renders | [§5 Re-renders](#5-understanding-re-renders) · page `#/performance` |
| 79–84 Best practices for production-ready React | [§6 Production checklist](#6-production-ready-checklist) |
| 79–84 Mini project: tested dashboard component set | [§7 Dashboard](#7-mini-project-tested-dashboard-component-set) · page `#/dashboard` |
| 79–84 Build and deployment workflow | [§8 Build & deploy](#8-build-and-deployment-workflow) |
| 79–84 Environment variables and production config | [§9 Environment config](#9-environment-variables-and-production-config) |
| 85–90 Capstone planning and execution | [§1 Plan](#1-planning) · [§2 Execution](#2-execution) |
| 85–90 Code review, debugging and polishing | [§10 Code review & debugging log](#10-code-review-debugging-and-polishing-log) |

---

## 1. Planning

### Problem
College group chats are full of "bet you…" arguments that never get settled. BOLBET turns them into timed yes/no bets
with a scoreboard. No real money is involved: clout is a made-up number.

### Users and core stories
| As a… | I want to… |
|---|---|
| Guest | browse open bets, the Wall and the leaderboard without an account |
| Student | register, log in, vote on a bet (one vote only), react, post my own bets and Wall posts |
| Student | see my clout grow when I call a bet correctly, and my rank on the weekly / all-time board |
| Anyone | see campus-wide numbers at a glance (dashboard) |

### Scope
**In:** accounts and sessions, bets with countdowns and automatic resolution, votes, reactions, clout ledger,
leaderboards, Wall posts with tags and likes, TV-show discovery (TVMaze API), GitHub profile viewer, dashboard.
**Out:** real money, chat, push notifications, native apps.

### Architecture
```
Browser (React SPA)
  ├─ Redux Toolkit store: bets · wallet · feed · wall      (shared server data)
  ├─ Context: Auth · Toasts · Settings · Composer          (app-wide UI state)
  └─ axios client ──HTTP/JSON──►  Express API (/api)
                                    ├─ auth middleware (bearer token → sessions table)
                                    └─ mysql2 pool ──►  MySQL 8
                                                         ├─ 17 tables (BCNF)
                                                         ├─ 11 procedures, 5 functions, 14 triggers, 9 views
                                                         └─ 2 scheduled events
```
The database is the source of truth. Every multi-step write (vote, create bet, resolve bet) is one stored procedure
in a transaction, so the rules hold even if the API has a bug.

### Milestones
| # | Milestone | Result |
|---|---|---|
| M1 | Single-file prototype (HTML + React via CDN, localStorage) | the original `bolbet-v2.html` |
| M2 | Split into a Vite project: one file per component, hook, slice and page | `frontend/src/` |
| M3 | MySQL schema, normalisation, procedures, triggers, views (DBMS evaluation) | `database/`, `docs/DBMS_PROJECT.md` |
| M4 | Express API on top of the procedures; frontend switched from localStorage to the API | `backend/` |
| M5 | Deploy: GitHub repo, Vercel (frontend + API as a serverless function), Aiven cloud MySQL | live site |
| M6 | Testing, performance, dashboard, production config, CI (this document) | 116 tests, CI pipeline |

---

## 2. Execution

| Area | Files |
|---|---|
| Pages (12) | `frontend/src/pages/` — Home, Bets, Dashboard, Discover, Wall, Leaderboard, Profile, Join, Login, How, Lab, Performance lab |
| Components | `frontend/src/components/{ui,form,bets,wall,dashboard,perf,layout,...}` |
| Custom hooks (15) | `frontend/src/hooks/` |
| State | `frontend/src/store/` (slices + memoised selectors), `frontend/src/context/` |
| Config | `frontend/src/config/appConfig.js`, `frontend/.env.*`, `frontend/vite.config.js` |
| Tests | next to the code they test (`Thing.jsx` → `Thing.test.jsx`), helpers in `frontend/src/test/` |
| API | `backend/src/` (routes → controllers → services → stored procedures) |
| CI | `.github/workflows/ci.yml` |

---

## 3. Testing

### 3.1 Tools
| Tool | Job |
|---|---|
| **Jest 30** | test runner, assertions (`expect`), mocks (`jest.mock`, `jest.fn`), fake timers |
| **React Testing Library** | renders components and finds elements the way a user would (by role, label, text) |
| **@testing-library/user-event** | realistic typing and clicking |
| **@testing-library/jest-dom** | DOM matchers: `toBeInTheDocument`, `toBeDisabled`, `toHaveAttribute` |
| **jsdom** | a fake browser DOM inside Node |
| **babel-jest** | compiles JSX for Jest (Vite builds the app with esbuild; Babel is only used by tests) |

Setup files: `frontend/jest.config.js`, `frontend/babel.config.cjs`, `frontend/src/test/setupTests.js`.
Vite's `import.meta.env` does not exist in Jest, so a 10-line Babel plugin in `babel.config.cjs` rewrites it to `process.env` during tests only.

```bash
cd frontend
npm test                 # run everything once
npm run test:watch       # re-run on save
npm run test:coverage    # with a coverage report (frontend/coverage/lcov-report/index.html)
```

### 3.2 The three kinds of test

**Unit tests** check one function or hook alone, with no UI.

| File | What it proves |
|---|---|
| `utils/format.test.js` | time formatting (table-driven `test.each`), fake clock for "3h ago" |
| `utils/validators.test.js` | every form rule: login, bet, post, registration, password strength |
| `config/appConfig.test.js` | env variables → settings (defaults, production mode, bad input) |
| `api/client.test.js` | error messages, retry with exponential backoff only for retryable errors |
| `store/betsSlice.test.js` | reducers are pure; a vote replaces one bet and keeps the others **the same object** |
| `store/walletSlice.test.js` | `extraReducers` reacting to another slice's actions |
| `store/selectors.test.js` | memoised selector returns the *same* object for the same input |
| `hooks/*.test.js` | `useDebounce`, `useForm`, `useSortableData`, `useHasPassed`, `useNow` with `renderHook` + fake timers |
| `utils/lazyWithPreload.test.js` | a chunk downloads once; a failed download can be retried |

**UI (component) tests** render one component and interact with it like a user.

| File | What it proves |
|---|---|
| `components/ui/Pagination.test.jsx` | current page, disabled buttons, ellipses, click → `onChange` |
| `components/ui/ErrorBoundary.test.jsx` | crash → message + retry; failed lazy chunk → "reload" message |
| `components/dashboard/*.test.jsx` | StatCard, BarChart (bar widths, tooltips, table view), DataTable (sorting, `aria-sort`, paging) |
| `components/perf/RenderDemo.test.jsx` | **memo actually skips renders**; without useCallback/useMemo it doesn't |

**Integration tests** render a whole page with the real store, router and contexts. Only the HTTP layer
(`src/api/*`) is mocked.

| File | Flow |
|---|---|
| `pages/LoginPage.test.jsx` | validation → API call (trimmed, lower-cased) → token saved → clout synced → redirect to `/bets`; wrong password shows the server's message |
| `components/bets/BetCard.test.jsx` | guest vote → redirect to login; logged-in vote → API → Redux → toast |
| `pages/BetsPage.test.jsx` | category from the URL, debounced search, filters, pagination, loading/error states |
| `pages/DashboardPage.test.jsx` | stats from the store, charts from two endpoints, period switch, filter, error + retry, refresh |
| `pages/RenderLabPage.test.jsx` | the React Profiler records commits |
| `App.test.jsx` | routing, lazy pages behind `<Suspense>`, data loading on start-up |

`src/test/renderWithProviders.jsx` wraps a component in the same providers as `main.jsx`, but with a fresh store per test
(`makeStore()` in `store/index.js`) and an in-memory router.

**End-to-end API test:** `backend/scripts/smoke-test.js` makes 19 real HTTP requests against a running API and a fresh
database: login, create bet, vote, double vote → 409, permission errors, delete. It runs in CI against a real MySQL server.

### 3.3 Results
```
Test Suites: 25 passed, 25 total
Tests:       116 passed, 116 total
Coverage:    54.5% statements · 48.2% branches · 50.3% functions · 56.6% lines
```
Everything tested in §3.2 is at or near 100% (utils, hooks, store, dashboard, login). Pages without tests
(Discover, Wall, Profile, Join) bring the total down. `jest.config.js` enforces a floor of 50% statements, so CI fails if coverage drops.

---

## 4. Performance optimisation

### 4.1 Code splitting and lazy loading
| Technique | Where |
|---|---|
| **Route-based splitting:** every page except Home is `React.lazy(() => import(...))` inside `<Suspense fallback={<PageLoader/>}>` | `src/routes.js`, `src/App.jsx` |
| **Prefetch on hover/focus:** `lazyWithPreload()` adds `.preload()`; navbar links call it on `mouseenter` | `src/utils/lazyWithPreload.js`, `Navbar.jsx` |
| **Component-level lazy loading:** the share modal (canvas code) downloads only when first opened | `components/bets/BetCard.jsx` |
| **Vendor chunks:** React, Redux and axios get their own files that stay cached across deployments | `vite.config.js` → `manualChunks` |
| **Smooth navigation:** React Router `v7_startTransition` keeps the old page visible while the next chunk loads | `src/routes.js` → `ROUTER_FUTURE` |

**Measured** (`npm run build`, sizes from Vite's report):

| | Before | After |
|---|---|---|
| JavaScript files | 1 | 24 |
| Loaded on first visit | 335.79 kB (112.33 kB gzip) | 300.07 kB (104.86 kB gzip) |
| Our own app code in the first download | 335.79 kB (all of it) | 45.35 kB (16.84 kB gzip) |
| Each other page | (in the big file) | 0.3–9.1 kB (0.2–3.6 kB gzip), downloaded on first visit |

The "after" build also contains two new pages (Dashboard, Performance lab), yet the first download is smaller,
because those pages are only fetched when visited. The vendor chunks (react 51.4 kB gzip, http 22.6 kB, redux 14.0 kB) are only re-downloaded when a library is upgraded.

### 4.2 Memoisation
| Tool | Where | Why |
|---|---|---|
| `React.memo` | `BetCard`, `PostCard`, `Countdown`, `StatCard`, `BarChart`, `DataTable` | skip re-rendering when props are unchanged. Redux Toolkit (Immer) keeps unchanged bets as the same object, so typing in the search box no longer re-renders every card |
| `useMemo` | Bets list filtering/sorting, dashboard chart data, sorted table rows, context values | avoid recomputing; give memoised children stable props |
| `useCallback` | AuthContext actions, `useSortableData().requestSort`, DataTable's sort accessor | stable function identity for memoised children and effect dependencies |
| `createSelector` | `store/selectors.js` | dashboard stats are computed once per change of the bets list, not on every poll or render |
| Constants outside components | `BET_COLUMNS` in `DashboardPage.jsx` | a new array every render would break `memo` |

### 4.3 Doing less work
- **Isolated countdown.** Before, every bet card subscribed to the 1-second clock, so each card re-rendered every second.
  Now only the small `<Countdown>` component subscribes, and closed bets don't subscribe at all. The card uses
  `useHasPassed(closesAt)`, which re-renders once, at closing time.
- **Lazy clock.** `useNow`'s single `setInterval` now starts with the first subscriber and stops with the last
  (`hooks/useNow.test.js` checks that no timer is left running).
- **Debounced search** (`useDebounce`, 300 ms) and **request cancellation** (AbortController in `useShowSearch`, `useUsernameCheck`).

---

## 5. Understanding re-renders

Open **More → Performance lab** (`#/performance`) on the live site.

A component re-renders when (1) its state changes, (2) a context it reads changes, or (3) its parent re-renders.
React compares props with `Object.is`, so a new function or object created during render always counts as "changed".

The demo (`components/perf/RenderDemo.jsx`) shows four children with live render counters (`hooks/useRenderCount.js`
writes the count straight into the DOM, so displaying it doesn't cause another render):

| Child | Typing 3 letters in the parent |
|---|---|
| Plain component | renders 3 more times |
| `React.memo` with a string prop | 0 extra renders |
| `React.memo` + function prop from `useCallback` | 0 extra renders |
| `React.memo` + inline arrow function (checkbox off) | renders every time: memo is defeated |

These exact numbers are asserted in `RenderDemo.test.jsx`, so the explanation is checked by a test, not just claimed.

The page also wraps the demo in `<Profiler onRender>` and lists the last commits with *actual* time (what really rendered)
vs *base* time (cost without memoisation). The measurements go into a small external store (`profilerStore.js`) because
calling `setState` from `onRender` would trigger another commit, and so on forever. React only reports Profiler timings
in development builds, so run `npm run dev` to see them.

A second table on the page shows which page chunks your browser has downloaded so far: code splitting, live.

Re-render rules applied elsewhere in the app:
- `LabPage` used `useSelector(s => s)` (re-renders on *any* state change, and react-redux warns about it); it now selects each slice separately.
- Context values are wrapped in `useMemo` (`AuthContext`, `SettingsContext`) so consumers don't re-render on every provider render.
- "Reset to page 1 when filters change" is done with derived state during render (`BetsPage`, `DataTable`), not a `useEffect` that would cost an extra render.

---

## 6. Production-ready checklist

| Practice | How |
|---|---|
| Error boundaries | `ErrorBoundary` around every route, `componentDidCatch` logs. A failed lazy chunk (e.g. after a redeploy) shows "reload" |
| Loading / empty / error states | every data view: skeletons, `EmptyState`, `ErrorState` with retry |
| Network resilience | axios interceptors, retry with exponential backoff for 5xx/429/offline only, request timeouts |
| Auth | token in localStorage, the server rejects expired tokens (401 → automatic logout event) |
| No secrets in the bundle | only public `VITE_*` values reach the browser; DB credentials live in Vercel env vars |
| Least privilege | the API logs in as `bolbet_app`, which cannot write votes/bets/clout directly (`database/08_dcl.sql`) |
| Environment-aware UI | production visitors see a friendly "can't reach server" message; developers get the `npm run dev` hint |
| Production build | Redux DevTools off, `console.log` stripped (errors kept), `es2020` target, vendor chunks |
| Accessibility | labelled inputs, roles (`alert`, `status`, `tab`, `tooltip`), `aria-sort`, keyboard-focusable chart rows, table view for charts, `prefers-reduced-motion` |
| Linting | ESLint 9 with `react-hooks/rules-of-hooks` and `exhaustive-deps` (`npm run lint`, clean) |
| Tests + CI | 116 tests and a coverage floor; GitHub Actions on every push |
| Upgrades | React Router v7 future flags already enabled, so no deprecation warnings |

---

## 7. Mini project: tested dashboard component set

Page: **Dashboard** in the navbar (`#/dashboard`). Data: Redux bets + `GET /api/meta/categories` (view `v_category_stats`)
+ `GET /api/leaderboard` (procedure `sp_get_leaderboard`).

| Component | Props | Tested behaviour |
|---|---|---|
| `StatCard` | `label, value, hint, icon, tone, loading` | renders values; skeleton while loading; accent class |
| `BarChart` | `title, data[{label,value}], formatValue, loading, emptyText` | one shared scale (largest = 100%); tooltip with share of total; **Table** view with the same numbers; empty/loading |
| `DataTable` | `columns[{key,label,render,sortValue,sortable,align,defaultDirection}], rows, pageSize, initialSort` | header click sorts and toggles; `aria-sort`; natural text order ("Bet 2" < "Bet 10"); empty values last in both directions; paging; back to page 1 when rows change |
| `useSortableData` | `(rows, initialSort, getValue)` | memoised sorting; never mutates the input |
| `selectBetStats` | Redux selector | totals, closest 50/50 call, memoised |

Chart design: one series per chart, so one colour (`#9b6bff`, checked against the dark card background for lightness and
≥ 3:1 contrast) and no legend. Bars are thin and rounded only at the value end. Values and labels use the normal text colours.
Every bar has a hover/focus tooltip, and every chart can switch to a table.

---

## 8. Build and deployment workflow

```
 developer ── git push ──► GitHub ──► GitHub Actions CI (.github/workflows/ci.yml)
                                        ├─ frontend: npm ci → lint → tests + coverage → vite build
                                        ├─ backend:  npm ci → syntax check
                                        └─ database + API: start MySQL 8 → install.sql → integrity check
                                                           → 10_use_cases.sql (exactly 12 expected errors)
                                                           → reinstall → start API as bolbet_app → smoke test
            ── vercel deploy --prod ──► Vercel
                                        ├─ npm install (frontend + backend)
                                        ├─ npm run build --prefix frontend → static files (frontend/dist)
                                        └─ api/index.js → Express app as a serverless function for /api/*
                                                          └─► Aiven MySQL 8 (TLS, CA-verified)
```

Commands:

| Where | Command | Does |
|---|---|---|
| frontend | `npm run dev` | dev server with hot reload, `/api` proxied to `localhost:5000` |
| frontend | `npm run check` | lint + tests + build: what CI runs |
| frontend | `npm run build && npm run preview` | build and serve the production files locally |
| backend | `npm run dev` / `npm start` | API with / without auto-restart |
| backend | `npm run smoke` | end-to-end API test against a running server |
| root | `vercel deploy --prod` | deploy to https://bolbet-three.vercel.app |

---

## 9. Environment variables and production config

All frontend settings are read in **one** module, `src/config/appConfig.js`. `buildConfig(env)` is a pure function,
so it is unit-tested with any set of variables.

| Variable | Default | `.env.development` | `.env.production` |
|---|---|---|---|
| `VITE_API_URL` | `/api` | `/api` (Vite proxy) | `/api` (same Vercel domain) |
| `VITE_POLL_MS` | `15000` (min 5000) | 15000 | 15000 |
| `VITE_APP_NAME` | `BOLBET` | `BOLBET (dev)` | `BOLBET` |
| `VITE_REDUX_DEVTOOLS` | on in dev, off in prod | true | false |

- Vite loads `.env.development` for `npm run dev` and `.env.production` for `npm run build`. Personal overrides go in `.env.local` (git-ignored).
- `VITE_*` values are **pasted into the JavaScript bundle and are public.** Secrets never go here. `.env.example` documents every variable.
- The app version comes from `package.json` via Vite's `define` (`__APP_VERSION__`) and appears in the footer ("BOLBET v2.1.0 · production build").
- Backend secrets (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_SSL_CA`, …) live in `backend/.env` locally and in Vercel's
  encrypted environment variables in production. None are in the repository.

---

## 10. Code review, debugging and polishing log

Real problems found while building this project, how each was found, and the fix.

| # | Problem | Found by | Fix |
|---|---|---|---|
| 1 | Sorting a table column in **descending** order put empty values *first* (the direction flip also flipped "empty goes last") | a unit test in `useSortableData.test.js` failed | compare empty values before applying the direction |
| 2 | Every bet card re-rendered **every second** because each one subscribed to the clock | code review of `BetCard` while adding `React.memo` | `<Countdown>` holds the clock; `useHasPassed` flips once; closed bets never subscribe |
| 3 | The clock's `setInterval` started at import time even with no countdown on screen (Jest could not exit cleanly) | writing tests for `useNow` | start on first subscriber, stop on last |
| 4 | The live site told visitors to *"Start the backend with npm run dev"* | seen on the deployed site when the database was off | message depends on `config.isProd` |
| 5 | After a redeploy, an open tab could request a page chunk that no longer exists → blank error | reviewing what code splitting changes | `ErrorBoundary` detects chunk errors and offers a reload |
| 6 | React Router printed v7 deprecation warnings in the console and in every test | test output | opted in to `v7_startTransition` and `v7_relativeSplatPath` |
| 7 | In `client.js` the axios interceptor's `config` parameter hid the imported app `config` | code review | import renamed to `appConfig` |
| 8 | 8 raw quote characters in JSX text | ESLint `react/no-unescaped-entities` | typographic quotes |
| 9 | `LabPage` selected the whole Redux state (`useSelector(s => s)`), so it re-rendered on any change | react-redux warning in the console | one selector per slice |
| 10 | "Bets I posted" filter compared the wrong field and was always empty | manual testing | compare `bet.creatorId` with `user.id` |
| 11 | API could not log in to MySQL 8 (`PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`) | first API start | allow RSA key retrieval only when MySQL is on the same machine; use TLS for cloud DBs |
| 12 | Vercel deploy failed: *"framework is set to services but no services are declared"* | deploy log | `"framework": null` in `vercel.json` |
| 13 | Cloud DB host "did not exist" right after powering the service on | `nslookup` showed the PC's DNS cache still held the old "not found" answer | `ipconfig /flushdns` |

Debugging lessons from writing the tests:
- **React retries a failed render once by itself**, so a component that fails only on its first render never reaches the
  error boundary. The test has to keep it failing until it is "fixed".
- **Incomplete mocks crash the tree**: after login `AuthContext` immediately calls `authApi.me()`. An unmocked call returned
  `undefined`, and `.then` on it threw inside an effect. Mock every call a flow makes, not just the obvious one.
- The React Profiler also records the first *mount* commit, so a "nothing recorded yet" message never shows on that page.
