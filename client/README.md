# LMS Client

Web app for the LMS, a React single-page app (SPA) built with Vite, Tailwind CSS and shadcn/ui
(plain JavaScript, ESM). It calls the API in [`../server`](../server).

The standards, stack, patterns and conventions live in [CLAUDE.md](CLAUDE.md). Read it before
adding code. The remaining work is in [SETUP_REMAINING.md](SETUP_REMAINING.md).

## Requirements

- Node.js 24 (see `.nvmrc`)
- The LMS server running on `http://localhost:3000` (see [`../server/README.md`](../server/README.md))

## Quick start

```bash
cd client
nvm use                     # Node version from .nvmrc
cp .env.example .env        # the defaults work with the server on localhost:3000
npm install
npm run dev                 # http://localhost:5173
```

In dev the Vite server proxies `VITE_API_BASE_URL` (`/api/v1`) to `API_PROXY_TARGET`, so the
browser calls the API on the same origin and the server needs no CORS.

Git hooks (lint-staged on commit) come from `server/`: run `npm install` in `server/` once to
install them.

### Run in Docker

The `web` service lives in `server/docker-compose.yml`, under the `full` profile:

```bash
cd ../server
docker compose --profile full up -d --build   # postgres + api on :3000 + web app on :8080
docker compose --profile full down
```

nginx serves the built app on `http://localhost:8080` and proxies `/api/` to the API.

## Environment variables

Every variable is listed in [.env.example](.env.example). The `VITE_*` ones are validated at
startup by `src/config/`; only they reach the browser bundle, so never put a secret in one.

| Variable                             | Default                 | Description                                               |
| ------------------------------------ | ----------------------- | --------------------------------------------------------- |
| `VITE_API_BASE_URL`                  | `/api/v1`               | API base incl. the server's `API_PREFIX`, no trailing `/` |
| `API_PROXY_TARGET`                   | `http://localhost:3000` | Dev only: where the Vite dev server forwards API requests |
| `VITE_DEV_ADMIN_EMAIL` / `_PASSWORD` | _(empty)_               | Dev only: seeded admin for the dev sign-in tab            |
| `VITE_DEV_USER_EMAIL` / `_PASSWORD`  | _(empty)_               | Dev only: seeded user for the dev sign-in tab             |

**Dev sign-in tab.** To skip the login form while developing, set `SEED_USER_PASSWORD` (and
`SEED_ADMIN_PASSWORD`) in `server/.env`, run `npm run db:seed` there, then put the same emails and
passwords in `client/.env.development.local` (never `.env`: `npm run build` refuses to run when
any `VITE_DEV_*` is set for it). A "Dev" tab then appears bottom-left on every page, signing in as
the admin or the user with one click.

In the Docker image `VITE_API_BASE_URL` is a build arg (baked into the bundle) and
`API_UPSTREAM` (default `http://api:3000`) is read by nginx at start.

## Scripts

| Script                  | What it does                                  |
| ----------------------- | --------------------------------------------- |
| `npm run dev`           | Vite dev server with hot reload               |
| `npm run build`         | Production build into `dist/`                 |
| `npm run preview`       | Serve `dist/` locally                         |
| `npm run lint`          | ESLint check                                  |
| `npm run lint:fix`      | ESLint, fixing what it can                    |
| `npm run format`        | Prettier, writing every file                  |
| `npm run format:check`  | Prettier check only                           |
| `npm test`              | Vitest, one run                               |
| `npm run test:watch`    | Vitest in watch mode                          |
| `npm run test:coverage` | One Vitest run with V8 coverage (`coverage/`) |

CI (`.github/workflows/client.yml`) runs lint, format check, build, tests and `npm audit`.

## Folder structure

Type-based folders inside `src/`, each with an import alias (`@components/…`, `@services/…`;
`@/…` for the `src/` root).

```text
client/
├── index.html            # entry HTML (+ inline no-flash theme script)
├── vite.config.js        # plugins, aliases, dev API proxy, Vitest config
├── components.json       # shadcn/ui config
├── Dockerfile            # Node build → unprivileged nginx
├── nginx/                # nginx site template + security headers
└── src/
    ├── main.jsx          # renders <App /> with the Redux store
    ├── App.jsx           # providers, router, toaster, devtools
    ├── assets/           # images, static files imported by code
    ├── components/       # app-specific components (AppSidebar, ThemeToggle)
    ├── config/           # env schema + the validated `config` object
    ├── constants/        # routes, API paths, query keys, error codes…
    ├── core/             # common components (ErrorState, PageLoader…)
    │   └── ui/           # shadcn/ui primitives
    ├── helpers/          # app helpers (form server errors)
    ├── hooks/            # custom React hooks
    ├── layouts/          # Root, Auth and App layouts
    ├── pages/            # one <Name>Page.jsx per route, lazy-loaded
    ├── routes/           # router + route guards
    ├── schemas/          # zod form schemas
    ├── services/         # httpClient, ApiError, queryClient, token storage
    ├── store/            # Redux store + slices (session, theme)
    ├── styles/           # index.css: Tailwind, design tokens, fonts
    ├── tests/            # tests mirroring src/, plus support/ (setup, render, MSW)
    └── utils/            # pure utilities (cn, dates, theme)
```
