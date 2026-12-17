# LMS Server

REST API for the LMS, built with Express 5, PostgreSQL and Prisma (plain JavaScript, ESM).

The standards, folder structure, module pattern and roadmap live in [CLAUDE.md](CLAUDE.md).
Read it before adding code.

## Requirements

- Node.js 24 (see `.nvmrc`; `engines` allows `>=20.11`)
- Docker with Compose, for the local PostgreSQL

## Quick start

```bash
cd server
nvm use                     # Node version from .nvmrc
cp .env.example .env        # must exist before npm install (postinstall loads the config);
                            # set JWT_*_SECRET and SEED_ADMIN_PASSWORD in it
npm install                 # also runs `prisma generate`
docker compose up -d        # PostgreSQL 18 on localhost:5432
npm run db:migrate          # apply migrations
npm run db:generate         # migrate dev no longer regenerates the client (Prisma 7)
npm run db:seed             # dev admin (+ dev user if SEED_USER_PASSWORD is set)
npm run dev                 # http://localhost:3000, restarts on change, pretty logs
```

Check it works:

```bash
curl http://localhost:3000/health        # liveness
curl http://localhost:3000/health/ready  # readiness (checks the database)
```

### Run everything in Docker

```bash
docker compose --profile full up -d --build   # postgres + migrate (one-shot) + api on :3000
                                              # + web app on :8080 (built from ../client)
                                              # (JWT_*_SECRET come from the shell or ./.env)
docker compose --profile full down            # stop (add -v to delete the database volume)
```

## Environment variables

Every variable is listed with a safe placeholder in [.env.example](.env.example) and validated
at startup by `src/config/index.js`; the process exits with a readable error when one is invalid.
Variables already set in the shell win over `.env`.

| Variable                 | Default                        | Description                                             |
| ------------------------ | ------------------------------ | ------------------------------------------------------- |
| `NODE_ENV`               | `development`                  | `development`, `production` or `test`                   |
| `PORT`                   | `3000`                         | HTTP port                                               |
| `API_PREFIX`             | `/api/v1`                      | Prefix for versioned API routes                         |
| `TRUST_PROXY_HOPS`       | `1`                            | Reverse proxies in front of the API (0-10)              |
| `LOG_LEVEL`              | `info`                         | pino level, or `silent`                                 |
| `CORS_ORIGINS`           | _(empty)_                      | Comma-separated allowed origins; empty turns CORS off   |
| `API_DOCS_ENABLED`       | `true` (`false` in production) | Serve Swagger UI at `/docs`                             |
| `DATABASE_URL`           | _(required)_                   | PostgreSQL connection string                            |
| `DB_POOL_MAX`            | `10`                           | Max connections in the pool (1-100)                     |
| `DB_SSL`                 | `false`                        | `true` for TLS with certificate verification            |
| `RATE_LIMIT_WINDOW_MS`   | `900000`                       | Global API rate-limit window in ms (15 min)             |
| `RATE_LIMIT_MAX`         | `300`                          | Requests per window per client IP                       |
| `JWT_ACCESS_SECRET`      | _(required)_                   | Access token secret, 32+ chars                          |
| `JWT_REFRESH_SECRET`     | _(required)_                   | Refresh token secret, 32+ chars, differs from access    |
| `JWT_ACCESS_EXPIRES_IN`  | `900`                          | Access token lifetime in seconds                        |
| `JWT_REFRESH_EXPIRES_IN` | `604800`                       | Refresh token lifetime in seconds                       |
| `BCRYPT_SALT_ROUNDS`     | `12`                           | bcrypt cost (4-15)                                      |
| `CLIENT_URL`             | `http://localhost:5173`        | Web client base URL, used for the links in emails       |
| `MAIL_PROVIDER`          | `log`                          | `log` (write emails to the log, don't send) or `resend` |
| `MAIL_FROM`              | `LMS <no-reply@example.com>`   | Sender; its domain must be verified with the provider   |
| `RESEND_API_KEY`         | _(none)_                       | Resend API key; required when `MAIL_PROVIDER=resend`    |
| `SEED_ADMIN_EMAIL`       | `admin@example.com`            | Dev admin created by `npm run db:seed`                  |
| `SEED_ADMIN_PASSWORD`    | _(none)_                       | Dev admin password; the seed refuses to run without it  |
| `SEED_USER_EMAIL`        | `user@example.com`             | Dev `user` account created by `npm run db:seed`         |
| `SEED_USER_PASSWORD`     | _(none)_                       | Dev user password; no dev user is created without it    |

## Scripts

| Script                      | What it does                                                |
| --------------------------- | ----------------------------------------------------------- |
| `npm start`                 | Run the server (`node src/server.js`)                       |
| `npm run dev`               | Run with nodemon and `pino-pretty` logs                     |
| `npm run lint`              | ESLint                                                      |
| `npm run lint:fix`          | ESLint with auto-fix                                        |
| `npm run format`            | Format every file with Prettier                             |
| `npm run format:check`      | Check formatting (used by CI)                               |
| `npm test`                  | Run the tests once (Vitest)                                 |
| `npm run test:watch`        | Run the tests in watch mode                                 |
| `npm run test:coverage`     | Run the tests with a coverage report in `coverage/`         |
| `npm run db:generate`       | Generate the Prisma client into `src/generated/prisma/`     |
| `npm run db:migrate`        | Create and apply a migration from schema changes (dev)      |
| `npm run db:migrate:create` | Create a migration without applying it                      |
| `npm run db:migrate:deploy` | Apply pending migrations (production / CI)                  |
| `npm run db:reset`          | Drop the database and re-apply every migration (dev only)   |
| `npm run db:seed`           | Create the dev accounts (idempotent, refuses in production) |
| `npm run db:studio`         | Open Prisma Studio                                          |
| `npm run docs:bruno`        | Regenerate the Bruno collection in `bruno/` from the docs   |

Prisma 7's `migrate dev` and `migrate reset` don't regenerate the client: run
`npm run db:generate` after them.

## API

Infrastructure endpoints are mounted at the root. Domain endpoints go under `API_PREFIX`
(`/api/v1`) and are rate limited per client IP.

**Interactive docs:** with the server running, open <http://localhost:3000/docs>. Log in with
`POST /api/v1/auth/login`, click **Authorize** and paste `data.tokens.accessToken` to call the
protected routes. Each route lists its fields (with dropdowns for fixed values) and an example
for every success and error case. The docs are on by default except in production
(`API_DOCS_ENABLED`).

**Bruno collection:** open the `bruno/` folder in [Bruno](https://www.usebruno.com/) and pick
the **Local** environment. Run **Auth / Register** or **Auth / Log in** first: the tokens are
kept as runtime variables and sent by every protected request (and by refresh/logout). Every
request's **Docs** tab lists its fields, rules and responses. The collection is generated from
the same OpenAPI docs as `/docs` (`npm run docs:bruno`), so don't edit it by hand; add your own
environments next to `Local.bru` (they are kept) and secrets in `bruno/.env` (git-ignored).

| Method   | Path                               | Access                        | Description                                                                           |
| -------- | ---------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| `GET`    | `/health`                          | Public                        | Liveness: 200 while the process is up. Checks no dependency                           |
| `GET`    | `/health/ready`                    | Public                        | Readiness: 200 when the database answers, 503 when it's down                          |
| `GET`    | `/docs`                            | Public (if enabled)           | Swagger UI: every route, its fields and all its responses, with "Try it out"          |
| `GET`    | `/docs/openapi.json`               | Public (if enabled)           | The OpenAPI 3.0 document (import into Postman, Bruno or a client generator)           |
| `POST`   | `/api/v1/auth/register`            | Public                        | Create a `user` account (201), returns the user and tokens                            |
| `POST`   | `/api/v1/auth/login`               | Public                        | Sign in with email and password, returns the user and tokens                          |
| `POST`   | `/api/v1/auth/refresh`             | Public                        | Exchange a refresh token for a new pair (the old refresh token stops working)         |
| `POST`   | `/api/v1/auth/logout`              | Public                        | Revoke the session of the given `refreshToken` (204)                                  |
| `PATCH`  | `/api/v1/auth/password`            | Verified                      | Change own password (204); signs out every other session                              |
| `POST`   | `/api/v1/auth/verify-email`        | Public                        | Verify the email with the `token` from the emailed link                               |
| `POST`   | `/api/v1/auth/verify-email/resend` | Public                        | Email a new verification link to `email` (same answer whether or not it exists)       |
| `POST`   | `/api/v1/auth/forgot-password`     | Public                        | Email a password reset link to `email` (same answer whether or not it exists)         |
| `POST`   | `/api/v1/auth/reset-password`      | Public                        | Set a new `password` with the reset link's `token` (204); signs out every session     |
| `GET`    | `/api/v1/users/me`                 | Any account (also unverified) | Own profile, with `emailVerification` (status and grace period countdown)             |
| `PATCH`  | `/api/v1/users/me`                 | Verified                      | Update own profile (name, address and phone fields)                                   |
| `GET`    | `/api/v1/users`                    | Admin                         | List (`page`, `limit`, `sortBy`, `sortOrder`, `search`, `accountType`, `isActive`)    |
| `POST`   | `/api/v1/users`                    | Admin                         | Create an account (201)                                                               |
| `GET`    | `/api/v1/users/:id`                | Admin                         | Get one account                                                                       |
| `PATCH`  | `/api/v1/users/:id`                | Admin                         | Update an account (not the password)                                                  |
| `DELETE` | `/api/v1/users/:id`                | Admin                         | Soft-delete an account (204)                                                          |
| `GET`    | `/api/v1/books`                    | Verified user                 | List books (paginated, sortable, search on title/author/ISBN, genre/availability)     |
| `POST`   | `/api/v1/books`                    | Admin                         | Add a book (201); it starts available                                                 |
| `GET`    | `/api/v1/books/:id`                | Verified user                 | Get one book                                                                          |
| `PATCH`  | `/api/v1/books/:id`                | Admin                         | Update a book (not `isAvailable`)                                                     |
| `DELETE` | `/api/v1/books/:id`                | Admin                         | Soft-delete a book (204); not while it is lent out or reserved                        |
| `GET`    | `/api/v1/loans/me`                 | Verified user                 | List your open loans with their books, soonest due first (at most 3)                  |
| `GET`    | `/api/v1/loans/history`            | Verified user (own) / Admin   | Your loans, open and returned, with fines (paginated; admin: any user via `?userId=`) |
| `GET`    | `/api/v1/loans/fines`              | Verified user (own) / Admin   | Your fines with their loans, unpaid total and overdue estimate (paginated)            |
| `POST`   | `/api/v1/loans`                    | Verified user                 | Borrow a book for yourself (201): due in 15 days, at most 3 books, no overdue/fines   |
| `POST`   | `/api/v1/loans/:id/return`         | Verified user (own) / Admin   | Return a book; late returns are fined Rs 20 per day (or part)                         |
| `POST`   | `/api/v1/loans/:id/renew`          | Verified user (own) / Admin   | Renew a loan for 15 more days (at most 3 times, not once overdue)                     |
| `GET`    | `/api/v1/reservations/me`          | Verified user                 | List your active reservations with their books, soonest to expire first (at most 3)   |
| `POST`   | `/api/v1/reservations`             | Verified user                 | Reserve an available book (201); collect it by borrowing within 30 days               |
| `POST`   | `/api/v1/reservations/:id/cancel`  | Verified user (own) / Admin   | Cancel an active reservation; the book becomes available again                        |

`/users`, `/books`, `/loans` and `/reservations` routes and `/auth/password` need `Authorization: Bearer <access token>`, from
`/auth/login` or `/auth/register`. When it expires (401 `TOKEN_EXPIRED`), get a new pair from
`/auth/refresh`. Each refresh token works once: use the new one from the response. Presenting a
used one again revokes that whole session. Register, login, change password and the four email-link
endpoints have a stricter rate limit (10 requests per 15 minutes per IP).

**Email verification.** Registering sends a verification link (to
`<CLIENT_URL>/verify-email?token=…`, valid 24 hours). An unverified account can still sign in for
3 days after registering, but its access token only works on `GET /users/me`: every other
protected route answers 403 `EMAIL_NOT_VERIFIED`. The user object from register, login and
`/users/me` has `emailVerification: { isVerified, verifiedAt, deadline, secondsRemaining,
isGracePeriodOver }` for showing a countdown. After the 3 days, login and refresh answer 403
`EMAIL_NOT_VERIFIED` (with `details.deadline`) until the email is verified. After verifying, call
`/auth/refresh` to get a token that works everywhere. Password reset links go to
`<CLIENT_URL>/reset-password?token=…` and are valid for 1 hour. Every link works once, and only the
latest one of each kind works. A link that is invalid, used or expired gives 400
`ACCOUNT_TOKEN_INVALID`.

With `MAIL_PROVIDER=log` (the default) nothing is sent. In development the email, link included,
appears in the server log.

Every response uses the same envelope, and every response carries an `X-Request-Id` header
(an incoming valid one is reused):

```json
{
  "success": true,
  "message": "Service is alive",
  "data": { "status": "ok", "uptime": 12.3, "timestamp": "2026-12-01T10:00:00.000Z" }
}
```

```json
{
  "success": false,
  "error": { "code": "NOT_FOUND", "message": "Route GET /nope not found" },
  "requestId": "…"
}
```

Clients should branch on `error.code`, never on `message`. See CLAUDE.md §8.3 and §10.

## Project layout

```
src/
├── server.js      # process entry: connect DB, listen, graceful shutdown
├── app.js         # builds the express app (no side effects; used by tests)
├── config/        # the only place that reads process.env
├── database/      # Prisma client singleton
├── common/        # shared base classes, constants, docs builders, helpers, middlewares, utils
└── modules/       # one folder per domain (incl. its <module>.docs.js) + the registry (index.js)
prisma/            # schema.prisma and migrations
scripts/           # dev scripts (generate-bruno.js)
bruno/             # Bruno collection, generated from the OpenAPI docs
tests/             # unit/ and integration/ (Vitest + Supertest)
```

## Development workflow

- A husky pre-commit hook runs ESLint and Prettier on staged files.
- CI (`.github/workflows/ci.yml` at the repo root) runs lint, format check, tests and
  `npm audit --audit-level=high` on every push to `main` and every pull request touching
  `server/`.
- Commits follow Conventional Commits (CLAUDE.md §15).
