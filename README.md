# BOLBET

[![CI](https://github.com/swagatgrover1013-star/bolbet/actions/workflows/ci.yml/badge.svg)](https://github.com/swagatgrover1013-star/bolbet/actions/workflows/ci.yml)

**Live:** https://bolbet-three.vercel.app (log in as `meera` / `Password@123`)

A campus prediction game (bet clout, never money), built as:

| Folder | What it is |
|---|---|
| `frontend/` | React 18 + Vite app: Redux Toolkit, Context API, React Router, axios. One file per component, page, hook, slice and API module. |
| `backend/`  | Node.js + Express REST API that talks to MySQL through stored procedures and views. |
| `database/` | MySQL 8 scripts: schema, indexes, functions, views, procedures, triggers, seed data, users/grants, events, and the use-case demo script. |
| `docs/`     | [DBMS_PROJECT.md](docs/DBMS_PROJECT.md): ER diagram, schema, normalization, use cases. [CAPSTONE.md](docs/CAPSTONE.md): planning, testing, performance, dashboard, production config, deployment, code review log. |

## 1. Install the database (MySQL 8)

```powershell
cd database
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p --default-character-set=utf8mb4 -e "source install.sql"
```

This drops and recreates the `bolbet` database, loads the demo data and creates two MySQL accounts:
`bolbet_app` (used by the API) and `bolbet_analyst` (read-only views).

Using MySQL Workbench instead? Open and run `01_schema.sql` to `09_events.sql` in order.

## 2. Start the API

```powershell
cd backend
npm install
copy .env.example .env      # defaults match 08_dcl.sql
npm run dev                 # http://localhost:5000/api/health
```

## 3. Start the website

```powershell
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Log in with **meera / Password@123** (all demo accounts use this password) or create your own account.

## Scripts

| Folder | Command | Does |
|---|---|---|
| frontend | `npm run dev` | dev server (hot reload, `/api` proxied to the backend) |
| frontend | `npm test` | 116 Jest + React Testing Library tests (unit, integration, UI) |
| frontend | `npm run test:coverage` | tests + coverage report in `frontend/coverage/` |
| frontend | `npm run lint` | ESLint (React + hooks rules) |
| frontend | `npm run build` / `npm run preview` | production build / serve it locally |
| frontend | `npm run check` | lint + test + build (what CI runs) |
| backend | `npm run dev` / `npm start` | API with / without auto-restart |
| backend | `npm run check` | syntax check of every backend file |
| backend | `npm run smoke` | 19 end-to-end checks against a running API (creates and deletes one test bet) |

GitHub Actions (`.github/workflows/ci.yml`) runs on every push: frontend lint, tests and build; backend check; and a job that
installs the database on MySQL 8, runs the use-case script, starts the API and runs the smoke test.

Frontend settings (API URL, poll interval, app name, Redux DevTools) come from `frontend/.env.development` /
`.env.production`; see `frontend/.env.example`. They are public. Never put secrets in a `VITE_` variable.

## Project layout

```
frontend/src/
  api/          axios instance + interceptors, one module per resource
  config/       appConfig.js: every environment-dependent setting in one place
  store/        Redux Toolkit slices (bets, wallet, feed, wall), memoised selectors, logger middleware
  context/      Auth, Toast, Settings, Composer providers
  hooks/        15 custom hooks (useForm, useDebounce, useSortableData, useHasPassed ...)
  components/   ui/, form/, bets/, wall/, dashboard/, perf/, shows/, profile/, layout/
  pages/        one file per route, lazy-loaded (see routes.js)
  test/         test helpers: renderWithProviders, fixtures, setup
  styles/       one CSS file per area
  *.test.jsx    tests live next to the code they test
backend/src/
  config/       env + MySQL pool (callProcedure helper)
  middleware/   auth (bearer token), validation, error handler
  controllers/  auth, users, bets, posts, meta
  services/     shared queries
  routes/       one router per resource
database/
  01_schema.sql ... 09_events.sql, install.sql, 10_use_cases.sql
```

## API

| Method | Path | Auth | Does |
|---|---|---|---|
| POST | /api/auth/register | – | `sp_register_user` |
| POST | /api/auth/login | – | check bcrypt hash, create session |
| POST | /api/auth/logout | ✓ | delete session |
| GET | /api/auth/me | ✓ | your profile |
| GET | /api/auth/check-username?username= | – | is it free? |
| GET | /api/bets | optional | all bets (+ your vote and clout) |
| POST | /api/bets | ✓ | `sp_create_bet` |
| DELETE | /api/bets/:id | ✓ | `sp_delete_bet` |
| POST | /api/bets/:id/vote | ✓ | `sp_place_vote` |
| POST | /api/bets/:id/reactions | ✓ | `sp_toggle_reaction` |
| GET | /api/posts?page=&limit=&q= | optional | Wall, paginated and searchable |
| POST / PUT / DELETE | /api/posts[/:id] | ✓ | create / edit / delete your post |
| POST | /api/posts/:id/like | ✓ | toggle like |
| GET | /api/users/me/stats, /badges, /ledger | ✓ | profile data |
| PATCH | /api/users/me/github | ✓ | link GitHub |
| GET | /api/leaderboard?period=weekly\|alltime | optional | `sp_get_leaderboard` |
| GET | /api/feed | – | activity feed |
| GET | /api/meta/colleges, /categories, /db-overview | – | lookup data |
| GET | /api/health | – | DB connection check |

## Deploying to Vercel

The repo deploys as **one Vercel project**:

- `frontend/` is built with Vite and served as static files.
- `api/index.js` runs the same Express app (`backend/src/app.js`) as a serverless function for every `/api/*` request.

Vercel cannot host MySQL itself, so the API needs a cloud MySQL 8 database (e.g. Aiven or Railway) that allows stored procedures, triggers and events:

1. Create the database, then run `database/install.sql` against it as the admin user. In `08_dcl.sql`, change `'localhost'` to `'%'` so `bolbet_app` can log in from Vercel.
2. In the Vercel project, go to **Settings → Environment Variables** and set:
   - `DB_HOST`, `DB_PORT`, `DB_USER=bolbet_app`, `DB_PASSWORD`, `DB_NAME=bolbet`
   - `DB_SSL=true`, plus `DB_SSL_CA` if your provider gives you a CA certificate
3. Redeploy (`vercel deploy --prod`).

Until the database is configured, the site loads but shows "BOLBET can't reach its server right now".
