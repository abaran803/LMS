# CLAUDE.md — LMS Server

This file defines the standards and the setup roadmap for the LMS backend.
The project is being built **incrementally, one setup feature per commit**. This file is the
source of truth: any code added — by a human or by Claude — must follow it.

---

## 0. How to work in this repo (read first)

- **Only build what is asked.** Do not scaffold roadmap items (§13) or domain modules (§14)
  that weren't requested in the current task. If a task needs something from the roadmap that
  doesn't exist yet, say so and ask before adding it.
- **One roadmap item per commit.** When an item is done, tick its checkbox in §13 in the same
  commit and update §1 "Current state".
- **Follow the standards even for the first file of a kind.** The first module, first
  migration, first test set the pattern for everything after them.
- If a standard here conflicts with a request, point out the conflict instead of quietly breaking
  the standard. If the standard needs to change, update this file in the same commit.
- Install dependencies only as part of the roadmap item that needs them, and pin them with
  `package-lock.json`.
- **Never commit or push.** Claude only makes the changes, then suggests a Conventional Commit
  message (§15) in the reply. The developer reviews, commits and pushes themselves.
- **Every API change updates the Swagger docs, without being asked (§8.7).** A route that is
  added, removed or changed (path, method, auth, params, body fields, response shape, a new
  error case or message) gets its `<module>.docs.js` updated in the same task, and a new module
  ships with its `<module>.docs.js` (startup fails without it). The docs are part of "done".
- **Every API change regenerates the Bruno collection, without being asked (§8.7).** After the
  `<module>.docs.js` change, run `npm run docs:bruno` and ship the updated `bruno/` files in the
  same task. Never hand-edit `bruno/`: change the docs (or `scripts/generate-bruno.js`) and
  regenerate.
- **Do not write test cases unless explicitly asked.** Don't add test files, test setup or test
  dependencies on your own initiative, even for new features. §12 describes how tests should look
  _when_ they are requested.

### 0.1 Keep this file in sync (automatic, mandatory)

This file must always describe what the codebase **actually** contains. Whenever a change, by
Claude or by the developer, adds, replaces or removes a library, pattern, folder, module,
middleware, shared service/helper/util, env var, script or convention, **update this file in the
same task without being asked**:

- Record it in **§1 Current state** (what exists and can be used now).
- If a library is added or swapped, update the **§3 stack table**, e.g. if `drizzle` replaces `prisma`
  for DB access, change the DB access row and update every section that mentions prisma (§4–§9,
  templates, §12.1, §13, §14).
- If it's a reusable building block (helper, service, middleware, base class, constant), list it
  in **§1** with its import path, so future code reuses it instead of re-implementing it.
- If it changes an endpoint (new route, field, enum value, status, error case, message), update
  the module's `<module>.docs.js` (§8.7), regenerate the Bruno collection
  (`npm run docs:bruno`) and update the README API table.
- Tick the matching item in **§13**, or add a new item if it wasn't on the roadmap.
- **Delete the finished part from `SETUP_REMAINING.md`** in the same commit, and the whole
  module once all its parts are done (domain modules are lettered A, B, …, their parts numbered
  from 1; an optional infra step keeps its number). Don't re-letter or renumber what's left. If a
  step is added to §13, add it there too.
- If the developer's code establishes a new pattern that differs from what's written here, adopt
  the developer's pattern as the standard and rewrite the affected section. Mention the change in
  the reply.
- Before writing new code, check §1 for what's already available. Prefer the libraries and
  shared code listed there, e.g. use `joi` for validation if §1 says it's installed.

## 1. Current state

> Living inventory: update whenever something is added, changed or removed (see §0.1).

**Status:** §13 item 1 (project init) done: `package.json` (ESM, `private`, `engines`
`node >=20.11`, subpath `imports` aliases from §4), `.nvmrc` (`24`, the current LTS line),
`.editorconfig` (matches the Prettier style in §7), `.gitignore`. §13 item 2 (lint & format)
done: `eslint.config.js` (flat config, rules from §13 item 2, `eslint-config-prettier` last),
`.prettierrc.json` (§7 style), `.prettierignore` (lockfile, coverage, generated Prisma client,
migrations). Markdown files are Prettier-formatted too. §13 item 3 (config) done:
`src/config/index.js` (loads `.env` with `dotenv`, validates with joi, exits 1 on invalid env)
and `.env.example`. §13 item 4 (logger) done: `src/common/utils/logger.js` (pino singleton,
JSON lines with `level` label, ISO `time`, `service`, `env`; redaction from §8.5; `silent` when
`NODE_ENV=test`). §13 item 5 (core utils & constants) done: `ApiError`, `ApiResponse` and
`src/common/constants/` (`HTTP_STATUS`, `ERROR_CODES`, app constants, barrel `index.js`).
§13 item 6 (app & server bootstrap) done: `src/app.js` (`class App`, the five `#register*` steps
from §8.6), `src/server.js` (`class Server`: listen, timeouts, idempotent graceful
shutdown, signal and fatal-error handlers; DB connect/disconnect is added in item 8),
`nodemon.json`, `start`/`dev` scripts. §13 item 7 (core middlewares) done: `requestId`,
`requestLogger` (pino-http), `notFound`, `errorHandler` in `src/common/middlewares/`, plus
helmet, the `CORS_ORIGINS` allowlist, compression and 1mb body limits wired into `App`. With no
routes yet every request gets the standard 404 envelope. §13 item 8 (database) done: Prisma 7
(`prisma-client-js` generator → `src/generated/prisma/`, git-ignored), `@prisma/adapter-pg`
driver adapter, `prisma/schema.prisma` (datasource + generator, no models yet),
`prisma.config.js`, `class Database` in `src/database/index.js` (connected by `Server#start`
before listening, disconnected on shutdown after the HTTP server closes), `db:*` + `postinstall`
scripts, `docker-compose.yml` with Postgres 18. §13 item 9 (base layer) done: `BaseRepository`
(`src/common/base/`), `object.helper.js` (`pick`, `omit`), `pagination.helper.js`
(`getPaginationParams`, `buildPaginationMeta`), `PAGINATION`/`SORT_ORDER` constants. §13 item
10 (validation) done: `validate()` middleware (`validate.middleware.js`, §8.4). §13 item 11
(registry + health) done: `src/modules/index.js` and the `health` module (see **Modules**).
§13 item 12 (rate limiting) done: `express-rate-limit`, `rateLimiter.middleware.js`
(`apiRateLimiter` mounted by `App` on the API prefix, `authRateLimiter` preset for credential
routes), `RATE_LIMIT_WINDOW_MS`/`RATE_LIMIT_MAX` env vars. §13 item 13 (testing) done: Vitest +
Supertest, `vitest.config.js`, `tests/setup.js`, unit tests for the helpers and integration tests
for health, 404, malformed JSON and the request id (see **Tests**). §13 item 14 (git hooks)
done: husky + lint-staged. §13 item 15 (Docker) done: multi-stage `Dockerfile`, `.dockerignore`,
`migrate` + `api` compose services under the `full` profile (see **Docker**). §13 item 16 (CI)
done: `.github/workflows/ci.yml` at the repo root. §13 item 17 (README) done: `server/README.md`
(quick start, env vars, scripts, API endpoints, layout; links here for the standards). Keep its
scripts, env var and API tables in sync when those change. **Setup roadmap complete.** Domain
modules (§14): `user` done, together with the shared auth building blocks it needs (`TokenService`,
`HashService`, `authenticate`/`authorize`, JWT + bcrypt env vars) and the dev-admin seed. `auth`
module done (register/login/refresh/logout/change password, stored refresh tokens with rotation
and reuse detection, email verification with a 3-day sign-in grace period, password reset), with
the email service (`MailService`, optional infra "email service") it needs. `book` module
(SETUP_REMAINING module A) done: add, list, get, update and delete books. `borrow` module
(SETUP_REMAINING module B) done: borrow, return and renew a book, list my open loans.
`reservation` module (SETUP_REMAINING module C) done: reserve and cancel a book, list my
active reservations. Optional infra
"OpenAPI / Swagger docs" done: Swagger UI at `/docs`, the OpenAPI 3.0 document at
`/docs/openapi.json`, built from a `<module>.docs.js` per module (see **API docs** below and
§8.7). A **Bruno collection** (`bruno/`, committed) is generated from that same OpenAPI document
by `npm run docs:bruno` (see **API docs** → Bruno below). The remaining steps are in
`SETUP_REMAINING.md`.

**Installed dependencies** (runtime / dev):

- runtime: `@prisma/adapter-pg` 7, `@prisma/client` 7, `bcryptjs` 3, `compression` 1, `cors` 2,
  `dotenv` 18, `express` 5, `express-rate-limit` 8, `helmet` 8, `joi` 18, `jsonwebtoken` 9, `pg` 8,
  `pino` 10, `pino-http` 11, `swagger-ui-express` 5 (brings `swagger-ui-dist` 5)
- dev: `eslint` 10, `@eslint/js` 10, `eslint-plugin-n` 18, `globals` 17, `eslint-config-prettier`
  10, `prettier` 3, `nodemon` 3, `pino-pretty` 13, `prisma` 7 (CLI), `vitest` 5,
  `@vitest/coverage-v8` 5, `supertest` 7

**Config:** `import config from '#config/index.js'`, a frozen object:
`config.env`, `config.isProduction`, `config.isTest`,
`config.app.{port, apiPrefix, clientUrl, trustProxyHops}` (`clientUrl`: web client base URL for
links in emails; `trustProxyHops`: the Express `trust proxy` value),
`config.log.level`, `config.cors.origins` (frozen array, empty = CORS off),
`config.docs.enabled` (serve `/docs`),
`config.db.{url, poolMax, ssl}`, `config.rateLimit.{windowMs, max}` (global API limiter),
`config.auth.{accessSecret, accessExpiresIn, refreshSecret, refreshExpiresIn, bcryptSaltRounds}`
(lifetimes in seconds), `config.mail.{provider, from, resendApiKey}`,
`config.seed.{adminEmail, adminPassword, userEmail, userPassword}` (dev seed only). Later steps add
their own groups together with their env vars.

**Available shared code** (`src/common/…`, with import path):

- `logger`: `import logger from '#common/utils/logger.js'`, the shared pino instance. Use
  `req.log` inside requests (added by `requestLogger`, carries the request id). Redacts the §8.5 keys at the top
  level and up to two levels deep (`*.key`, `*.*.key`), plus `res.headers["set-cookie"]`,
  censored as `[REDACTED]`. Writes plain JSON only; pretty-printing is done by piping through
  `pino-pretty` in dev (`npm run dev`).
- `ApiError`: `import ApiError from '#common/utils/ApiError.js'`. Throw via the factories
  `badRequest(msg?, details?)` 400, `validation(details, msg?)` 422, `unauthorized(msg?, code?)`
  401, `forbidden(msg?)` 403, `notFound(msg?)` 404, `conflict(msg?, details?)` 409,
  `internal(msg?, cause?)` 500 (`isOperational: false`). For any other status use
  `new ApiError(statusCode, message, { code, details, cause, isOperational })`. Every factory has a
  default message.
- `ApiResponse`: `import ApiResponse from '#common/utils/ApiResponse.js'`. `send(res, { statusCode,
message, data, meta })`, `ok(res, data, message?, meta?)`, `created(res, data, message?)`,
  `noContent(res)`. `data` defaults to `null`; `meta` is left out of the body when not given.
- Middlewares: `import { requestId, requestLogger, notFound, errorHandler, validate,
apiRateLimiter, authRateLimiter, authenticate, authenticateAllowUnverified, authorize } from
'#common/middlewares/index.js'`
  (always import from the barrel). The first four and `apiRateLimiter` are already wired into
  `App`; modules don't use them directly. Modules use `authenticate`/`authorize`, `validate` (and
  `authRateLimiter` on credential routes) in their routes.
  - `authenticate` (`auth.middleware.js`): needs `Authorization: Bearer <access token>`
    (scheme case-insensitive) of a **verified** account and sets
    `req.user = { id, accountType, sessionId, emailVerified }` (`sessionId` = the token's `sid`,
    the refresh token family it was issued with, or `null`). Missing header → 401
    `UNAUTHORIZED`; malformed header or bad token → 401 `TOKEN_INVALID`; expired → 401
    `TOKEN_EXPIRED`; token with `ev: false` (unverified email, or no `ev` claim) → 403
    `EMAIL_NOT_VERIFIED`. Trusts the token until it expires (does not re-read the user), so a
    deactivated/deleted account keeps access for at most `JWT_ACCESS_EXPIRES_IN`. A whole router
    can use it with `router.use(authenticate)`. Use it by default.
  - `authenticateAllowUnverified`: the same without the verification check. Only for the routes
    an unverified account may use during its grace period (today only `GET /users/me`).
  - `authorize(...accountTypes)`: route factory, put after `authenticate`. Throws a `TypeError`
    when built with no or unknown account types. 403 `FORBIDDEN` when `req.user.accountType` is
    not allowed, 401 if `req.user` is missing.
  - `requestId`: sets `req.id` (incoming `X-Request-Id` if it matches `REQUEST_ID_PATTERN`,
    else a UUID) and echoes it in the response header.
  - `requestLogger`: pino-http on the shared logger, one line per request, level by status
    (5xx `error`, 4xx `warn`, else `info`), `/health` and `/health/*` not logged.
  - `notFound`: `ApiError.notFound('Route <METHOD> <path> not found')` (no query string).
  - `errorHandler`: §8.2 mapping. Prisma errors are matched by `err.name`, not `instanceof`,
    so it doesn't import the generated client. express/body-parser `http-errors` with
    `expose: true` and a 4xx status (e.g. 415) keep their status with code `BAD_REQUEST`.
    Non-operational errors always send the masked message `Internal server error`. Sets
    `res.err`; never logs itself.
  - `validate({ params?, query?, body? })`: per-route factory taking joi schemas. Throws a
    `TypeError` when the router is built for a missing/non-joi schema or an unknown key. At
    request time validates each part with `{ abortEarly: false, stripUnknown: true, convert:
true }` (labels unquoted: `email is required`), a missing `req.body` is validated as `{}`.
    Every failure from every part goes into one `ApiError.validation(details)` (422,
    `details[]` of `{ location, field, message }`, in `params` → `query` → `body` order). On
    success merges the coerced values into `req.validated`, so several `validate()` calls can
    be chained on one route.
  - `apiRateLimiter` / `authRateLimiter` (`rateLimiter.middleware.js`, `express-rate-limit`):
    keyed by `req.ip` (IPv6 grouped by /56 by the library), in-memory store (per process; needs
    a shared store such as Redis before running several instances), skipped when
    `NODE_ENV=test`. Over the limit they call `next()` with a 429 `ApiError` (`RATE_LIMITED`), so
    the response is the standard envelope from `errorHandler`. Headers: IETF draft-8 `RateLimit`
    and `RateLimit-Policy` (policy names `"api"` / `"auth"`), no legacy `X-RateLimit-*`.
    `apiRateLimiter` uses `config.rateLimit` and is mounted by `App#registerSecurity` on
    `config.app.apiPrefix` only (before the parsers), so `/health` is never limited.
    `authRateLimiter` uses `AUTH_RATE_LIMIT_WINDOW_MS`/`AUTH_RATE_LIMIT_MAX` (10 per 15 min) and
    is added per route before `validate()`; it counts on top of the global limiter.
- Shared services (`src/common/services/`, each exports the class (named) and a default
  singleton built from `config`):
  - `import hashService, { HashService } from '#common/services/hash.service.js'`:
    `hash(plain)`, `compare(plain, hash)` (bcryptjs, cost `BCRYPT_SALT_ROUNDS`). Passwords must
    be capped at 72 bytes by validation (`passwordField` in `user.validation.js`).
  - `import tokenService, { TokenService } from '#common/services/token.service.js'`:
    `signAccessToken({ id, accountType }, sessionId?)` (adds the `sid` claim),
    `signRefreshToken({ id })` (random `jti`, so every token is unique),
    `generateAuthTokens(user, sessionId)` → `{ accessToken, refreshToken, tokenType: 'Bearer',
expiresIn }` (seconds), `verifyAccessToken(token)` → `{ id, accountType, sessionId }`
    (`sessionId` `null` without `sid`), `verifyRefreshToken(token)` → `{ id }`,
    `hashToken(token)` → SHA-256 hex (what `refresh_tokens` stores), `refreshExpiresIn` getter
    (seconds), `generateOneTimeToken()` → 43 base64url chars (32 random bytes) for email links,
    stored with `hashToken`. Access tokens carry `ev` (email verified when signed, from
    `user.emailVerifiedAt`); `verifyAccessToken` returns it as `emailVerified` (missing claim →
    `false`). HS256 and issuer `lms-server` pinned on sign and verify, separate secrets, `type`
    claim checked, `sub` = user id. Failures throw 401 `TOKEN_EXPIRED` / `TOKEN_INVALID`.
  - `import mailService, { MailService } from '#common/services/mail.service.js'`:
    provider-agnostic email. `send({ to, subject, text, html?, replyTo?, from? })` →
    `{ id }` (throws on failure; `from` defaults to `MAIL_FROM`), `trySend(message, context?)` →
    boolean, never rejects, logs success/failure with `context` (never the body), safe to start
    without awaiting. `providerName` getter. Constructor `{ provider?, from?, logger? }`; warns at
    startup when `MAIL_PROVIDER=log` in production. No queue yet: sends run in the request
    process.
  - Mail providers (`src/common/services/mailProviders/`): each a class with `name` and
    `send(outgoingMail) → Promise<{ id }>` (the `MailProvider` typedef in `mail.service.js`).
    `createMailProvider(config.mail, { logger, isDevelopment })` in `index.js` picks one by
    `MAIL_PROVIDER`. `LogMailProvider` (`log.provider.js`): sends nothing, logs the email; the
    text body (with its links) only when `NODE_ENV=development`. `ResendMailProvider`
    (`resend.provider.js`): Resend HTTP API with the built-in `fetch` (no SDK),
    `MAIL_SEND_TIMEOUT_MS` timeout, throws on non-2xx with the status and the start of the body;
    `fetch` injectable for tests. **To switch or add a provider**: new class in this folder, value
    in `MAIL_PROVIDERS`, its env vars in config, a `case` in `createMailProvider`. Callers don't
    change.
- Constants: `import { HTTP_STATUS, ERROR_CODES, SERVICE_NAME, REQUEST_ID_HEADER } from
'#common/constants/index.js'` (always import from the barrel).
  - `HTTP_STATUS` (`http.constants.js`): `OK`, `CREATED`, `NO_CONTENT`, `MOVED_PERMANENTLY`, `BAD_REQUEST`,
    `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PAYLOAD_TOO_LARGE`,
    `UNPROCESSABLE_ENTITY`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`, `SERVICE_UNAVAILABLE`.
  - `ERROR_CODES` (`error.constants.js`): `BAD_REQUEST`, `VALIDATION_ERROR`, `UNAUTHORIZED`,
    `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, `INTERNAL_ERROR`,
    `SERVICE_UNAVAILABLE`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, `INVALID_CREDENTIALS` (login),
    `EMAIL_NOT_VERIFIED` (403: unverified token, or sign-in past the grace period),
    `ACCOUNT_TOKEN_INVALID` (400: email link token unknown, used, expired or outdated).
    Other domain-specific codes are
    added with their module.
  - `accountType.constants.js`: `ACCOUNT_TYPES` (`USER` `'user'`, `ADMIN` `'admin'`) and
    `ACCOUNT_TYPE_VALUES`, mirroring the Prisma `enum AccountType`.
  - `auth.constants.js`: `TOKEN_TYPES` (`ACCESS`, `REFRESH`), `BEARER_SCHEME` (`'Bearer'`),
    `JWT_ALGORITHM` (`'HS256'`), `EMAIL_VERIFICATION_GRACE_PERIOD_MS` (3 days), `AUTH_MESSAGES`.
  - `mail.constants.js`: `MAIL_PROVIDERS` (`LOG` `'log'`, `RESEND` `'resend'`),
    `MAIL_PROVIDER_VALUES`, `RESEND_API_URL`, `MAIL_SEND_TIMEOUT_MS` (10s). Also imported by
    `src/config` for the `MAIL_PROVIDER` schema.
  - `app.constants.js`: `SERVICE_NAME` (`'lms-server'`, used by the logger), `REQUEST_ID_HEADER`
    (`'X-Request-Id'`), `SHUTDOWN_TIMEOUT_MS` (10s), `KEEP_ALIVE_TIMEOUT_MS` (65s),
    `HEADERS_TIMEOUT_MS` (66s), `REQUEST_ID_PATTERN` (`/^[\w-]{1,128}$/`), `BODY_LIMIT`
    (`'1mb'`), `HEALTH_PATH` (`'/health'`), `AUTH_RATE_LIMIT_WINDOW_MS` (15 min),
    `AUTH_RATE_LIMIT_MAX` (10). The auth preset is a constant, not an env var, so a deploy can't
    loosen it by accident.
  - `docs.constants.js`: `DOCS_PATH` (`'/docs'`), `DOCS_SPEC_PATH` (`'/openapi.json'`),
    `OPENAPI_VERSION` (`'3.0.3'`), `API_DOCS_INFO` (`TITLE`, `VERSION`: the API contract
    version, bump it with the `API_PREFIX` version), `BEARER_SECURITY_SCHEME` (`'bearerAuth'`),
    `DOCS_CONTENT_TYPES` (`JSON`, `FORM`).
  - `pagination.constants.js`: `PAGINATION` (`DEFAULT_PAGE` 1, `DEFAULT_LIMIT` 20,
    `MAX_LIMIT` 100) and `SORT_ORDER` (`ASC` `'asc'`, `DESC` `'desc'`, also Prisma's `orderBy`
    directions). Use them in list query schemas too.
- Helpers (pure, named exports):
  - `import { pick, omit } from '#common/helpers/object.helper.js'`: new object with only / all
    but the given **own** keys; never mutate; `null`/`undefined` input gives `{}`.
  - `import { getPaginationParams, buildPaginationMeta } from
'#common/helpers/pagination.helper.js'`. `getPaginationParams({ page, limit })` →
    `{ page, limit, offset }` (invalid or missing values fall back to the defaults, `limit` is
    capped at `MAX_LIMIT`). `buildPaginationMeta({ page, limit, total })` → the §8.3 `meta`
    (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`).
  - `import { getEmailVerificationStatus, withEmailVerification } from
'#common/helpers/emailVerification.helper.js'`. `getEmailVerificationStatus({ emailVerifiedAt,
createdAt }, now?)` → `{ isVerified, verifiedAt, deadline, secondsRemaining,
isGracePeriodOver }` (`deadline` = `createdAt` + grace period, `null` once verified).
    `withEmailVerification(user, now?)` → a copy of `user` with `emailVerification` added (the
    shape sent by register, login and `GET /users/me`).
- API docs building blocks (`src/common/docs/`, used by every `<module>.docs.js`, §8.7):
  - `import { operation, DOCS_AUTH, successResponse, noContentResponse, requestBody, pathParam,
queryParam, errorCase, validationCase, errorResponses, schemaRef, successEnvelope } from
'#common/docs/openapi.helper.js'` (pure builders). `operation({ summary, description?, auth,
parameters?, requestBody?, responses, errors? })` builds one route: `auth` is `DOCS_AUTH.NONE`
    or `DOCS_AUTH.BEARER` (lock icon, uses the "Authorize" token); `responses` holds the success
    response(s) by status; `errors` is a list of `ErrorCase`s, grouped by status, each one a
    named example (full error envelope) in Swagger UI. `successResponse({ description, message,
dataSchema?, data?, meta? })` wraps `data` in the §8.3 envelope with an example;
    `requestBody({ schema, example })` offers form fields first (one input per field, enums as
    dropdowns) and JSON second. `errorCase(status, code, message, summary, details?)`,
    `validationCase(summary, details[])` (422).
  - `import { COMMON_COMPONENTS, COMMON_ERRORS, API_ERRORS, AUTH_LIMITED_API_ERRORS, BODY_ERRORS,
TOKEN_ERRORS, VERIFIED_TOKEN_ERRORS, ADMIN_TOKEN_ERRORS } from
'#common/docs/openapi.components.js'`. `COMMON_COMPONENTS`: the `bearerAuth` scheme, the
    `ErrorResponse`, `ValidationErrorDetail` and `PaginationMeta` schemas, the `RequestId` and
    `RateLimit*` headers. The error-case lists match the common middlewares: `API_ERRORS`
    (global 429 + 500, every `/api` route), `AUTH_LIMITED_API_ERRORS` (adds the
    `authRateLimiter` 429), `BODY_ERRORS` (400 malformed JSON, 413), `TOKEN_ERRORS`
    (`authenticateAllowUnverified`), `VERIFIED_TOKEN_ERRORS` (`authenticate`),
    `ADMIN_TOKEN_ERRORS` (+ `authorize(ADMIN)`). Their messages copy the ones in
    `rateLimiter`, `errorHandler` and `ApiError`: change both together.
- `BaseRepository`: `import BaseRepository from '#common/base/BaseRepository.js'`, extended by
  every module repository (§6.1). Throws a `TypeError` at construction for an unknown Prisma
  model name or a missing/empty `select`. Exposes `this.select` for subclass queries.
  `findAndCount` defaults `orderBy` to `[{ createdAt: 'desc' }, { id: 'desc' }]` (stable offset
  pages). `updateById` is one `update` with `{ id, deletedAt: null }` and turns `P2025` into
  `null`; `deleteById` uses `updateMany`/`deleteMany` and returns `count > 0`.

**Database:** `import database from '#database/index.js'`, the process-wide `Database`
instance (the class is also a named export, `Database`, for tests or a second connection). It is
the only place a `PrismaClient` is created.

- `database.client`: the PrismaClient (`database.client.course.findMany(…)`). Repositories use it
  through `BaseRepository`, never directly from services.
- `connect()`: `$connect()` plus `SELECT 1`, so startup fails fast (exit 1) when the DB is
  unreachable. Called by `Server#start`; don't call it elsewhere.
- `isHealthy()`: `SELECT 1`, returns a boolean and never throws (for `/health/ready`).
- `transaction(fn, options?)`: interactive `$transaction`; pass the `tx` to every repository call.
- `disconnect()`: closes the pool. Called by `Server#shutdown`.
- Pool (`pg` via `PrismaPg`): `max` = `DB_POOL_MAX`, TLS with certificate verification when
  `DB_SSL=true`, 5s connection timeout, 30s idle timeout. Prisma `warn` events go to the shared
  logger. Prisma `error` events are not logged, because failed queries are also thrown and get
  logged once by the caller / `errorHandler`.
- Import the generated client only as `#src/generated/prisma/index.js` (e.g. for the
  `Prisma` namespace in JSDoc types). It is a CommonJS build; named ESM imports from it work.

**Bootstrap:** `import App from '#src/app.js'`; `new App().app` is the express app with no side
effects (use it in tests). `src/server.js` is the process entry: it instantiates `Server` and
calls `start()` at module load, so never import it from other code.

**Modules** (`src/modules/…`):

- Registry `src/modules/index.js`: creates every module once (dependency order, deps passed
  through constructors) and exports frozen `rootModules` (mounted by `App#registerRoutes` at
  their `path` from `/`) and `apiModules` (mounted at their `path` on one router under
  `config.app.apiPrefix`). Add a new module there, never in `App`, and add it to
  `documentedRootModules` / `documentedApiModules` (both exported, frozen; the Bruno generator
  reads them) so the docs include it. Unknown paths under
  the prefix still get the standard 404.
- Every module except `docs` sets `this.docs` to its `<module>.docs.js` default export
  (`{ tag, paths, schemas? }`, §8.7).
- `docs` (root, `DOCS_PATH` = `/docs`): created **last** in the registry, and only when
  `config.docs.enabled`. `DocsModule({ rootModules, apiModules, apiPrefix })`; `DocsService`
  builds the OpenAPI document once at startup from every module's `docs` (paths prefixed with
  the mount path, the module's tag added to each operation, `components.schemas` merged into
  `COMMON_COMPONENTS`) and throws a `TypeError` when a module has no `docs`, an operation has no
  `summary`/`responses`, or two modules declare the same path or schema name.
  - `GET /docs` → 301 to `/docs/` (the page's assets are relative); `GET /docs/` Swagger UI
    (`SWAGGER_UI_OPTIONS` in `docs.constants.js`: persisted "Authorize" token, filter box,
    request duration); static UI files below it. The page loads the document from
    `./openapi.json` (`swaggerUrl`), never embedded: `swaggerUi.serveFiles()` in
    swagger-ui-express 5 defaults `swaggerUrl` to `{}`, which overrides an embedded document and
    leaves the page empty. `GET /docs/openapi.json`: the bare document (not in the
    `ApiResponse` envelope, so tools can import it).
  - `info.description` (`DOCS_DESCRIPTION`) explains auth, bodies, envelope, lists, rate limits
    and the request id. `servers: [{ url: '/' }]`, so "Try it out" calls the serving host. Not
    rate limited (outside the API prefix); helmet's default CSP works with it.
- **Bruno collection** (`bruno/`, generated, committed; `scripts/generate-bruno.js`, run with
  `npm run docs:bruno`): builds the OpenAPI document with `DocsService` from
  `documentedRootModules` / `documentedApiModules` (the same one `/docs` serves, so it works
  even with `API_DOCS_ENABLED=false`) and converts it to `.bru` files. No new dependency. Output:
  `bruno.json`, `collection.bru` (Bearer auth `{{accessToken}}` inherited by every lock route,
  a post-response script that stores `data.tokens.accessToken`/`refreshToken` as runtime
  variables, the API description as docs), `environments/Local.bru` (`baseUrl`
  `http://localhost:3000`, fixed so the output doesn't depend on `.env`), one folder per tag
  (`folder.bru` with the tag description) and one request per operation, named after its
  `summary` (unique per tag, else the script throws), in docs order. Requests: JSON body = the
  docs' JSON example, with `refreshToken`/`accessToken` fields replaced by `{{…}}`; query params
  with a default are enabled, the others disabled; path params use the schema `example`; public
  routes `auth: none`. Each request's Docs tab holds its auth, params and body field tables
  (type, required, rules) and every response status with its message / error examples. A run
  deletes everything in `bruno/` except `environments/` (only `Local.bru` is rewritten, other
  environments are kept) and `.env` (git-ignored, Bruno secrets). Output is deterministic, so
  an unchanged API gives no diff. `bruno/` is in `.prettierignore` and `.dockerignore`.
- `health` (root, `HEALTH_PATH` = `/health`): no repository; `HealthService` takes `{ database }`
  (defaults to the shared instance in `HealthModule`, override it in tests).
  - `GET /health`: liveness, 200 `data: { status: 'ok', uptime, timestamp }`. Checks no
    dependencies, so a DB outage never gets the container restarted.
  - `GET /health/ready`: readiness via `database.isHealthy()`. 200
    `data: { status: 'ok', checks: { database: 'up' } }`; when down, 503 `SERVICE_UNAVAILABLE`
    with `error.details: { checks: { database: 'down' } }`.
  - Constants in `health.constants.js`: `HEALTH_READY_PATH`, `HEALTH_STATUS`, `HEALTH_MESSAGES`.
  - Docs in `health.docs.js`.
- `auth` (api, `/auth`): `AuthModule({ userModule, hashService?, tokenService?, mailService?,
database?, clientUrl? })`. `AuthService` uses `userModule.service` (to create accounts),
  `userModule.repository`, its own `RefreshTokenRepository` (`refreshToken.repository.js`,
  exposed as `authModule.repository`) and `AccountTokenRepository` (`accountToken.repository.js`,
  exposed as `authModule.accountTokenRepository`); repository files are named after their table,
  not the module. Register, login, refresh, logout and the four email-link routes are public;
  register, login and the email-link routes run `authRateLimiter` before `validate()`.
  - Sessions: register/login start a refresh token **family** (a new UUID, also the `sid` claim
    of the access tokens issued in it). Table `refresh_tokens` (model `RefreshToken`: `userId`
    FK cascade, `familyId`, `tokenHash` unique SHA-256 hex, `expiresAt`, `revokedAt`) stores
    only hashes. Revoked/expired rows are kept (no cleanup job yet). Access tokens stay
    stateless: revoking a session doesn't cut off an access token already issued (at most
    `JWT_ACCESS_EXPIRES_IN`).
  - `RefreshTokenRepository`: `findByTokenHash`, `revokeIfActive(id)` → boolean,
    `revokeFamily(familyId)`, `revokeAllForUser(userId, { exceptFamilyId })` → counts. Revokes
    are conditional `updateMany`s (`revokedAt: null`), so concurrent requests can't both win.
  - `POST /auth/register` (201): body `email`, `password` (`passwordField`), `name`; anything
    else is stripped and the account is always `user`. Returns `data: { user, tokens }` (`user`
    with `emailVerification`; the access token has `ev: false`) and emails a verification link
    in the background. 409 if the email is taken.
  - `POST /auth/login`: body `email`, `password` (only bounded, max 1024 chars, so passwords set
    under older rules still work). A bcrypt compare always runs, against a dummy hash (made once,
    lazily, with the same cost) when the email is unknown. Unknown email or wrong password → 401
    `INVALID_CREDENTIALS`; correct password on an inactive account → 403; unverified past the
    grace period → 403 `EMAIL_NOT_VERIFIED` with `details.deadline`. Sets `lastLoginAt` and
    returns `data: { user, tokens }` (`user` with `emailVerification`).
  - `POST /auth/refresh`: body `refreshToken`. **Rotation**: in one transaction the presented
    token is revoked and a new pair is issued in the same family. Unknown token (or `sub` ≠ the
    row's user) → 401 `TOKEN_INVALID`. **Reuse detection**: an already revoked token (including
    the loser of two concurrent refreshes) revokes its whole family, logs a warning and → 401
    `TOKEN_INVALID`. Re-reads the user: missing/deleted → 401 `TOKEN_INVALID`, inactive → 403,
    unverified past the grace period → 403 `EMAIL_NOT_VERIFIED`. Returns `data: { tokens }`;
    the new access token's `ev` reflects the current verification (how a client gets an
    unrestricted token after verifying).
  - `POST /auth/logout` (204): body `refreshToken` (same `refreshBody`), no access token needed.
    Revokes the token's family. Idempotent for unknown/revoked tokens; a JWT that doesn't verify
    (bad signature, expired) → 401.
  - **Email verification**: `users.email_verified_at` (`null` = unverified). An unverified
    account may sign in during `EMAIL_VERIFICATION_GRACE_PERIOD_MS` (3 days) after `createdAt`,
    with restricted access tokens (`ev: false`, rejected by `authenticate`); after it, login and
    refresh are refused until verified. Verified by a verification link, or implicitly by a
    password reset. An admin changing a user's email clears it (`UserService#update`).
  - **One-time email link tokens**: table `account_tokens` (model `AccountToken`: `userId` FK
    cascade, `type` enum `email_verification`/`password_reset`, `tokenHash` unique SHA-256 hex,
    `email` the link was sent to, `expiresAt`, `usedAt`). Valid for `ACCOUNT_TOKEN_TTL_MS` (24h
    verification, 1h reset), once, and only while the user's email still equals `email`.
    Issuing one deletes the unused ones of that type (only the latest link works); using one
    deletes the rest. Links: `<CLIENT_URL><CLIENT_LINK_PATHS.*>?token=…` (`/verify-email`,
    `/reset-password`, client pages). Issue + send run in the background
    (`#emailAccountTokenInBackground`, never rejects, failures logged), so the request doesn't
    wait for the provider and the public endpoints take the same time whether or not the account
    exists. Resend/forgot skip silently within `ACCOUNT_TOKEN_RESEND_COOLDOWN_MS` (60s) of the
    previous email of that type (stops inbox flooding from many IPs). Email content in
    `auth.emails.js` (`buildVerificationEmail`, `buildPasswordResetEmail`; text + HTML, values
    HTML-escaped). Used/expired rows are kept (no cleanup job yet).
  - `AccountTokenRepository`: `findUsable(tokenHash, type)` (unused, unexpired),
    `findLatest(userId, type)`, `consumeIfUnused(id)` → boolean (conditional `updateMany`),
    `deleteUnused(userId, type)` → count.
  - `POST /auth/verify-email`: body `token`. Marks the email verified (no-op if it already is)
    and uses up the token; 200, `data: null`. Bad/used/expired/outdated token → 400
    `ACCOUNT_TOKEN_INVALID`. The client then refreshes to get `ev: true`.
  - `POST /auth/verify-email/resend`: body `email`. Public (works past the grace period, when
    the user can't sign in). Emails a new link if the account exists, is active and unverified;
    always 200 with the same message.
  - `POST /auth/forgot-password`: body `email`. Emails a reset link if the account exists and is
    active; always 200 with the same message.
  - `POST /auth/reset-password` (204): body `token`, `password` (`passwordField`). Token checked
    before hashing. Inactive account → 403 (token not used up). In one transaction: uses the
    token, sets the password, marks the email verified if it wasn't, revokes **every** refresh
    token family. Access tokens already issued stay valid until they expire.
  - `PATCH /auth/password` (204): `authenticate`, then `authRateLimiter`, then `validate()`. Body
    `currentPassword` (only bounded, like login) and `newPassword` (`passwordField`, must differ
    from the current one → 422). Wrong current password → 400 `BAD_REQUEST` (not 401, so clients
    don't treat it as an expired session); account deleted → 401 `TOKEN_INVALID`; inactive → 403.
    In the same transaction as the update, every other session's refresh tokens are revoked
    (the `sid` of the access token is kept; no `sid` → all revoked). Access tokens already issued
    stay valid until they expire.
  - Constants in `auth.constants.js`: paths, `CLIENT_LINK_PATHS`, `CLIENT_LINK_TOKEN_PARAM`,
    `REFRESH_TOKEN_MODEL`, `REFRESH_TOKEN_SELECT`, `ACCOUNT_TOKEN_MODEL`, `ACCOUNT_TOKEN_TYPES`
    (mirrors the Prisma enum), `ACCOUNT_TOKEN_SELECT`, `ACCOUNT_TOKEN_TTL_MS`,
    `ACCOUNT_TOKEN_RESEND_COOLDOWN_MS`, `ACCOUNT_TOKEN_PATTERN`, `AUTH_LIMITS`,
    `AUTH_MODULE_MESSAGES` (the shared token messages stay in `common/constants`
    `AUTH_MESSAGES`).
  - Docs in `auth.docs.js` (schemas `AuthTokens`, `AuthSession`).
- `book` (api, `/books`): `BookModule()`, no dependencies; exposes `service` and `repository`
  for the borrow and reservation modules. Every route runs `authenticate`; catalogue writes are
  admin only via `authorize(ADMIN)` in the routes (as in `user`).
  - `GET /books` (any verified user): pagination, `sortBy` from `BOOK_SORTABLE_FIELDS`
    (`createdAt` default, `updatedAt`, `title`, `author`, `publishedYear`), `sortOrder` (default
    `desc`), `search` (case-insensitive `contains` on title or author, or on the ISBN after the
    term is normalized like a stored ISBN), filters `genre` (case-insensitive exact) and
    `isAvailable`. Fields in `BOOK_NULLABLE_SORT_FIELDS` (`publishedYear`) sort nulls last in
    both directions; `id` breaks ties.
  - `POST /books` (201, admin): body `title`, `author` (required), `isbn`, `publisher`,
    `publishedYear`, `genre`, `description` (optional; `null` leaves one empty, empty strings are
    rejected). `isAvailable` is not accepted: a new book is always available, and only the
    borrow/reservation flows will change it. `isbn` has hyphens and spaces stripped and is
    uppercased before matching `ISBN_PATTERN` (ISBN-10 or ISBN-13); `publishedYear` is an integer
    from `PUBLISHED_YEAR_MIN` (1000) up to the current UTC year (checked per request). 409
    `CONFLICT` (`BOOK_MESSAGES.ISBN_TAKEN`) when a non-deleted book has the ISBN (a race hits
    the partial unique index → P2002 → 409).
  - `GET /books/:id` (any verified user): `id` must be a UUID (422 otherwise); 404 `NOT_FOUND`
    (`BOOK_MESSAGES.NOT_FOUND`) when there is no such book or it was deleted.
  - `PATCH /books/:id` (admin): `updateBookBody` has the create fields, all optional, at least one
    (422 on `{}`). `title`/`author` cannot be cleared, the optional fields are cleared with `null`,
    `isAvailable` is not accepted. 404 `NOT_FOUND` when missing or deleted; 409 `CONFLICT`
    (`ISBN_TAKEN`) when **another** non-deleted book has the ISBN (its own ISBN is fine).
  - `DELETE /books/:id` (204, admin): soft delete, which frees the ISBN for a new book. 404
    `NOT_FOUND` when missing or already deleted; 409 `CONFLICT`
    (`BOOK_MESSAGES.NOT_AVAILABLE_FOR_DELETE`) when the book is lent out or reserved
    (`isAvailable: false`). The availability check and the delete are one `updateMany`
    (`deleteAvailableById`), so a concurrent borrow can't slip in between.
  - `BookService`: `list`, `getById`, `create`, `update`, `delete`. `BookRepository`:
    `isbnExists(isbn, { excludeId? })` (ISBN already normalized), `deleteAvailableById(id)`,
    `markUnavailableIfAvailable(id)` → boolean (one conditional `updateMany`; used by `borrow`
    and `reservation`), `markAvailable(id)` → boolean (a returned loan or an expired
    reservation; used by `borrow` and `reservation`),
    `list({ search, genre, isAvailable, limit, offset, orderBy })`.
  - Constants in `book.constants.js`: `BOOK_MODEL`, `BOOK_PATH`, `BOOK_ID_PATH`, `BOOK_PUBLIC_SELECT`,
    `BOOK_SORTABLE_FIELDS`, `BOOK_DEFAULT_SORT_BY`, `BOOK_NULLABLE_SORT_FIELDS`, `BOOK_LIMITS`, `ISBN_PATTERN` (mirrors the DB CHECK), `ISBN_SEPARATORS`, `BOOK_MESSAGES`.
  - Docs in `book.docs.js` (schema `Book`).
- `borrow` (api, `/loans`): `BorrowModule({ userModule, bookModule, database? })`.
  `BorrowService` uses `userModule.repository`, `bookModule.repository`, its own
  `LoanRepository` (`loan.repository.js`, exposed as `borrowModule.repository`) and
  `FineRepository` (`fine.repository.js`, exposed as `borrowModule.fineRepository`) and
  `ReservationRepository` (`reservation.repository.js`, exposed as
  `borrowModule.reservationRepository`). The borrow module owns the `reservations` table because
  borrowing collects reservations and the `reservation` module needs the loan and fine
  repositories: the dependency goes one way, reservation → borrow (§5.2). Every route runs
  `authenticate`. Rules from `SETUP_REMAINING.md` live in `LOAN_RULES`.
  - `GET /loans/me` (200, any verified user): the signed-in user's open loans (`returnedAt`
    null), each the `Loan` with its `book`, soonest `dueAt` first (`id` breaks ties). At most
    `MAX_OPEN_LOANS`, so no pagination or query params; `[]` when none. Declared before the
    `/:id` routes (§10). Returned loans are listed by `GET /loans/history`.
  - `GET /loans/history` (200, any verified user): the borrowing history, one page of a user's
    loans, open and returned, each the `Loan` with its `book` and its `fine` (`null` when it cost
    none; `LOAN_HISTORY_SELECT`). Query `loanHistoryQuery`: pagination, `sortBy` from
    `LOAN_SORTABLE_FIELDS` (`borrowedAt` default, `dueAt`, `returnedAt`), `sortOrder` (default
    `desc`), `status` (`LOAN_HISTORY_STATUSES`: `open` or `returned`; both when left out) and
    `userId` (UUID). Fields in `LOAN_NULLABLE_SORT_FIELDS` (`returnedAt`) sort nulls last in both
    directions; `id` breaks ties. Without `userId` it is the signed-in user's history; a
    non-admin passing another user's `userId` gets 403 `FORBIDDEN` (`HISTORY_FORBIDDEN`, checked
    in the service), an admin may pass anyone's (an unknown `userId` gives an empty page).
    Declared before the `/:id` routes (§10).
  - `GET /loans/fines` (200, any verified user): one page of a user's fines, each the `Fine` with
    its `loan` (and the loan's `book`; `FINE_WITH_LOAN_SELECT`). Query `fineListQuery`:
    pagination, `sortBy` from `FINE_SORTABLE_FIELDS` (`createdAt` default, `amount`, `paidAt`),
    `sortOrder` (default `desc`), `status` (`FINE_STATUSES`: `paid` or `unpaid`; both when left
    out) and `userId` (UUID), same access rule as the history (403 `FINES_FORBIDDEN`). `paidAt`
    (`FINE_NULLABLE_SORT_FIELDS`) sorts nulls last. `meta` is the pagination meta plus `summary`,
    over all the user's fines and open loans whatever the page or `status`: `unpaidCount`,
    `unpaidTotal`, and an estimate for overdue open loans not charged yet: `accruing`
    (`[{ loan, amount }]`, `calculateFine(dueAt, now)` for each open loan past `dueAt`, soonest
    due first) and `accruingTotal`. Amounts are rupees as decimal strings. Docs use the
    `metaSchema` option of `successResponse` (schema `FineListMeta`). Declared before the `/:id`
    routes (§10).
  - `POST /loans` (201, any verified user, always for themselves): body `bookId` (UUID). In one
    transaction: locks the user's `users` row (`UserRepository#lockForUpdate`, so one user's
    borrows are serialized), then refuses with 409 `CONFLICT` when the user already has this
    book (`ALREADY_BORROWED`), has an open loan past `dueAt` (`OVERDUE_LOANS`), has an unpaid
    fine (`UNPAID_FINES`) or holds `MAX_OPEN_LOANS` (3) books (`LOAN_LIMIT_REACHED`), in that
    order. The limit counts open loans plus active, unexpired reservations
    (`ReservationRepository#findActiveByUser`), minus the user's reservation of this book if any.
    If the user has an active reservation of the book, it is collected
    (`markCollectedIfActive`: `status = collected`, `closedAt`) and the book, already
    unavailable, is not claimed again. Otherwise another user's expired reservation of the book
    is expired first (lazy expiry, private `#releaseExpiredReservation`: `expireStaleForBook`,
    then `markAvailable`), then the book is claimed with `markUnavailableIfAvailable`: 404
    (`BOOK_NOT_FOUND`) when missing/deleted, 409 (`BOOK_UNAVAILABLE`) when lent out or reserved
    by someone else. Creates the loan with
    `dueAt = borrowedAt + LOAN_PERIOD_DAYS` (15). Account deleted after the token was issued →
    401 `TOKEN_INVALID`; deactivated → 403 (`ACCOUNT_INACTIVE`). Returns the `Loan` with an
    embedded `book` summary (`id`, `title`, `author`, `isbn`). Lock order for later flows:
    user row first, then book/loan rows.
  - `POST /loans/:id/return` (200): `id` a UUID (422 otherwise). The borrower returns their own
    loan, an admin anyone's (ownership checked in the service); someone else's loan → 404
    (`LOAN_NOT_FOUND`) for a non-admin, so ids can't be probed. In one transaction: locks the
    borrower's `users` row (lock order as above; its result isn't checked, so a deactivated or
    deleted borrower's book can still come back), closes the loan with `markReturnedIfOpen`
    (409 `ALREADY_RETURNED` if it was closed, so two concurrent returns can't both charge),
    marks the book available, re-reads the loan and, when returned after `dueAt`, creates an
    unpaid fine of `LOAN_RULES.FINE_PER_DAY` (Rs 20) per day **or part of a day** late
    (`calculateFine` in `borrow.service.js`, `Math.ceil`). Returns `data: { loan, fine }`
    (`fine` `null` when on time; `amount` is a Prisma `Decimal`, serialized as a string such as
    `"60"`). No reservation hand-over yet: module C must change this to keep the book set aside
    for the next reservation instead of making it available.
  - `POST /loans/:id/renew` (200): `id` a UUID (422 otherwise). Same ownership rule as return
    (borrower or admin; someone else's loan → 404 `LOAN_NOT_FOUND` for a non-admin). In one
    transaction: locks the borrower's `users` row (lock order as above). Borrower deleted → 401
    `TOKEN_INVALID` when renewing their own loan, else 403 (`ACCOUNT_INACTIVE`); deactivated →
    403 (`ACCOUNT_INACTIVE`). Re-reads the loan after the lock, then refuses with 409 `CONFLICT`
    when it was returned (`ALREADY_RETURNED`), is past `dueAt` (`LOAN_OVERDUE`: return it and
    pay the fine instead, so a renewal can't wipe out a fine) or was renewed `MAX_RENEWALS` (3)
    times (`RENEWAL_LIMIT_REACHED`; the DB CHECK backs it up), in that order. Then sets
    `dueAt = dueAt + LOAN_PERIOD_DAYS` (from the current due date, not from now) and increments
    `renewalCount` (`BaseRepository#updateById`). Unpaid fines don't block a renewal. Returns
    the `Loan`. No reservation check is needed: only an available book can be reserved, so a
    lent-out book never has someone else's reservation.
  - `LoanRepository`: `findOpenByUser(userId)` → `[{ bookId, dueAt }]` (for the borrowing
    rules), `listOpenByUser(userId)` → full loans with their book, by `dueAt` (for `/loans/me`),
    `listHistoryByUser({ userId, status, limit, offset, orderBy })` → `{ rows, total }` (loans
    with book and fine, for `/loans/history`; its own query because `findAndCount` always uses
    `LOAN_PUBLIC_SELECT`),
    `markReturnedIfOpen(id, returnedAt)` → boolean (conditional `updateMany`). `FineRepository`:
    `hasUnpaid(userId)`, `listByUser({ userId, status, limit, offset, orderBy })` → `{ rows,
total }` (fines with their loan, for `/loans/fines`), `sumUnpaid(userId)` → `{ count, total }`
    (`total` a decimal string, `'0'` when none) (fines are created with `BaseRepository#create`).
    `BorrowService` shares `buildOrderBy` (sort whitelist + nulls last + `id` tie-break) and
    `assertCanView` (own or admin) between the history and the fines.
    `ReservationRepository`: `findActiveByUser(userId, now)` → `[{ id, bookId }]` (active and
    `expiresAt > now`), `expireStaleForBook(bookId, now)` → boolean (marks the book's active
    reservation past `expiresAt` as `expired`, `closedAt = now`; the caller frees the book),
    `listActiveByUser(userId, now)` → full reservations (`RESERVATION_PUBLIC_SELECT`), by
    `expiresAt` (for `/reservations/me`), `markCollectedIfActive(id, now)` → boolean, `markCancelledIfActive(id, now)` → boolean (active
    and `expiresAt > now`); all conditional `updateMany`s. Reservations are
    created with `BaseRepository#create` (returns `RESERVATION_PUBLIC_SELECT`).
  - Constants in `borrow.constants.js`: `LOAN_MODEL`, `FINE_MODEL`, `BORROW_PATH`,
    `BORROW_ME_PATH`, `BORROW_HISTORY_PATH`, `BORROW_FINES_PATH`, `BORROW_RETURN_PATH`, `BORROW_RENEW_PATH`, `DAY_MS`, `LOAN_RULES` (`MAX_OPEN_LOANS`
    (loans and reservations together), `LOAN_PERIOD_DAYS`, `LOAN_PERIOD_MS`, `MAX_RENEWALS`
    (mirrors the DB CHECK), `FINE_PER_DAY`), `LOAN_PUBLIC_SELECT`, `FINE_PUBLIC_SELECT`,
    `LOAN_HISTORY_SELECT`, `LOAN_HISTORY_STATUSES`, `LOAN_SORTABLE_FIELDS`,
    `LOAN_DEFAULT_SORT_BY`, `LOAN_NULLABLE_SORT_FIELDS`, `FINE_WITH_LOAN_SELECT`,
    `FINE_STATUSES`, `FINE_SORTABLE_FIELDS`, `FINE_DEFAULT_SORT_BY`, `FINE_NULLABLE_SORT_FIELDS`,
    `RESERVATION_MODEL`, `RESERVATION_STATUSES` (mirrors the Prisma enum),
    `RESERVATION_PUBLIC_SELECT` (the reservation with its full `book` (`BOOK_PUBLIC_SELECT`) and
    `user` `{ id, name, email }`), `BORROW_MESSAGES`.
  - Docs in `borrow.docs.js` (tag `Loans`, schemas `Loan`, `LoanBook`, `Fine`,
    `LoanHistoryEntry`, `FineWithLoan`, `AccruingFine`, `FineSummary`, `FineListMeta`,
    `LoanReturn`).
- `reservation` (api, `/reservations`): `ReservationModule({ userModule, bookModule,
borrowModule, database? })`. Has no repository of its own: `repository` is
  `borrowModule.reservationRepository`, and `ReservationService` also uses
  `borrowModule.repository` (loans), `borrowModule.fineRepository`, `userModule.repository` and
  `bookModule.repository`. Every route runs `authenticate`. Rules in `RESERVATION_RULES`
  (`HOLD_PERIOD_DAYS` 30, `HOLD_PERIOD_MS`).
  - `GET /reservations/me` (200, any verified user): the signed-in user's active reservations
    (`status = active` and `expiresAt > now`, so a lazily-unexpired one is left out), each
    `toReservationResponse` with its `book`, soonest `expiresAt` first (`id` breaks ties). At
    most `MAX_OPEN_LOANS`, so no pagination or query params; `[]` when none. Declared before the
    `/:id` routes (§10). Closed reservations are not listed by any route yet (the borrowing
    history, `GET /loans/history`, lists loans only).
  - `POST /reservations` (201, any verified user, always for themselves): body `bookId` (UUID).
    In one transaction: locks the user's `users` row (same lock order as borrowing), then
    refuses with 409 `CONFLICT` when the user has borrowed this book (`ALREADY_BORROWED`), has
    already reserved it (`ALREADY_RESERVED`), has an overdue loan (`OVERDUE_LOANS`), has an
    unpaid fine (`UNPAID_FINES`) or holds `MAX_OPEN_LOANS` (3) loans and reservations together
    (`LIMIT_REACHED`), in that order. Then expires a stale reservation of the book (lazy expiry,
    the user's own included) and claims the book with `markUnavailableIfAvailable`: 404
    (`BOOK_NOT_FOUND`), 409 (`BOOK_UNAVAILABLE`) when lent out or reserved. Only available books
    can be reserved (no queue). Creates the reservation with
    `expiresAt = reservedAt + HOLD_PERIOD_DAYS`. Account deleted → 401 `TOKEN_INVALID`;
    deactivated → 403 (`ACCOUNT_INACTIVE`). Returns `toReservationResponse` (see below).
  - `POST /reservations/:id/cancel` (200): `id` a UUID (422 otherwise). The reserver or an admin;
    someone else's reservation → 404 (`RESERVATION_NOT_FOUND`) for a non-admin, so ids can't be
    probed. In one transaction: locks the reserver's `users` row (same lock order; its result
    isn't checked, so a deactivated or deleted user's reservation can still be cancelled), then
    `markCancelledIfActive` (`status = cancelled`, `closedAt`) and `markAvailable` on the book.
    Otherwise re-reads the reservation: 409 `CONFLICT` `ALREADY_CANCELLED`, `ALREADY_COLLECTED`
    or `RESERVATION_EXPIRED` by its status. Still `active` but past `expiresAt` (lazy expiry): it
    is marked `expired` and the book freed, the transaction commits, and then 409
    `RESERVATION_EXPIRED` is thrown (throwing inside would roll the expiry back). Returns
    `toReservationResponse`.
  - `reservation.mapper.js`: `toReservationResponse(row)` →
    `{ id, status, dateReserved, expiresAt, closedAt, createdAt, updatedAt, book, reservedBy }`
    (`reservedAt` is sent as `dateReserved`, the `user` relation as `reservedBy`, the shape the
    developer asked for).
  - **Lazy expiry** (no background job yet, optional infra 19): an active reservation past
    `expiresAt` no longer counts (limits, collecting), but its row stays `active` and its book
    stays `isAvailable: false` until someone reserves or borrows that book. Until then the book
    looks unavailable in `GET /books` and can't be deleted.
  - Constants in `reservation.constants.js`: `RESERVATION_PATH`, `RESERVATION_ME_PATH`, `RESERVATION_CANCEL_PATH`,
    `RESERVATION_RULES`,
    `RESERVATION_MESSAGES`.
  - Docs in `reservation.docs.js` (tag `Reservations`, schemas `Reservation`, `ReservationUser`;
    `book` reuses `Book`).
- `user` (api, `/users`): `UserModule({ hashService? })` exposes `service` and `repository` for
  other modules (used by `AuthModule`). Every route runs `authenticate` except `GET /users/me`,
  which runs `authenticateAllowUnverified` (registered before `router.use(authenticate)`).
  - `GET /users/me` (any account, also unverified): own profile plus `emailVerification`
    (`UserService#getMe`). `PATCH /users/me` (verified): own profile. The PATCH accepts only
    `USER_PROFILE_FIELDS` (`name`, `country`, `state`, `city`, `address`, `postalCode`,
    `countryCode`, `phoneNumber`).
  - Admin only: `GET /users` (pagination, `sortBy` from `USER_SORTABLE_FIELDS`, `sortOrder`,
    `search` on name/email, filters `accountType`, `isActive`), `POST /users` (201, any account
    type), `GET /users/:id`, `PATCH /users/:id` (also `email`, `accountType`, `isActive`; no
    password), `DELETE /users/:id` (204, soft delete).
  - `UserService`: `getById`, `getMe` (with `emailVerification`), `list`, `create` (409
    `EMAIL_TAKEN` check + bcrypt hash; a race still hits the unique index → P2002 → 409; accounts
    it creates are unverified unless `emailVerifiedAt` is passed, as the seed does),
    `updateProfile`, `update(actorId, id, data)` (a changed email clears `emailVerifiedAt`),
    `delete(actorId, id)`. An admin can't delete their own account or change their own
    `accountType`/`isActive` (403), so the last admin can't lock everyone out.
  - `UserRepository`: `findByEmail`, `findByEmailWithPassword` / `findByIdWithPassword` (add
    `passwordHash`; auth only, never returned to clients), `updatePassword(id, passwordHash)`,
    `markEmailVerified(id)`, `touchLastLogin(id)`, `lockForUpdate(id, tx)` (`SELECT … FOR
UPDATE` via tagged `$queryRaw`, `tx` required; → `{ id, isActive }` or `null`), `emailExists(email, { excludeId })`, `list({ search,
accountType, isActive, limit, offset, orderBy })`. Emails are passed already lowercased.
  - Docs in `user.docs.js`. It also exports what the auth docs reuse: `USER_FIELD_DOCS` (email,
    password, name, accountType, isActive), `USER_DOC_SCHEMAS` (`User`, `EmailVerification`,
    `UserWithEmailVerification`) and the `USER_EXAMPLE` / `NEW_USER_EXAMPLE` /
    `VERIFIED_STATUS_EXAMPLE` / `UNVERIFIED_STATUS_EXAMPLE` examples.
  - Validation: `emailField` (trim, lowercase, email, max 255), `passwordField` (8+ chars,
    lower + upper + digit, at most 72 **bytes**) and `nameField` are exported for reuse (auth,
    seed). Optional
    profile fields: `null` clears, empty strings are rejected. `countryCode` (dialing code like
    `+91`) and `phoneNumber` (4-14 digits, national number) are sent together or not at all,
    and are both set or both `null`.

**Env vars** (also in `.env.example`): `NODE_ENV` (`development`|`production`|`test`, default
`development`), `PORT` (default `3000`), `API_PREFIX` (default `/api/v1`; must start with `/`,
no trailing `/`), `TRUST_PROXY_HOPS` (0-10, default `1`; reverse proxies in front of the API,
set to `2` when deployed behind Caddy + the client's nginx), `LOG_LEVEL` (pino level or `silent`, default `info`), `CORS_ORIGINS`
(comma-separated exact http(s) origins, no path/trailing `/`/`*`; default empty = CORS off),
`API_DOCS_ENABLED` (boolean; empty = default: `true`, `false` when `NODE_ENV=production`),
`DATABASE_URL` (required, `postgres://` or `postgresql://`; no default because it holds the
password), `DB_POOL_MAX` (1-100, default `10`), `DB_SSL` (boolean, default `false`),
`RATE_LIMIT_WINDOW_MS` (1000 to 86400000 ms, default `900000` = 15 min), `RATE_LIMIT_MAX`
(requests per window per IP, 1-100000, default `300`), `JWT_ACCESS_SECRET` and
`JWT_REFRESH_SECRET` (required, no default, 32+ chars, must differ), `JWT_ACCESS_EXPIRES_IN`
(seconds, 60-86400, default `900`), `JWT_REFRESH_EXPIRES_IN` (seconds, 3600-7776000, default
`604800`), `BCRYPT_SALT_ROUNDS` (4-15, default `12`), `CLIENT_URL` (http(s) URL, optional path,
no trailing `/`/query/fragment, default `http://localhost:5173`), `MAIL_PROVIDER` (`log`|`resend`,
default `log`), `MAIL_FROM` (default `LMS <no-reply@example.com>`), `RESEND_API_KEY` (no default,
required when `MAIL_PROVIDER=resend`, empty = unset), `SEED_ADMIN_EMAIL` (default
`admin@example.com`), `SEED_ADMIN_PASSWORD` (no default; the seed refuses to run without it),
`SEED_USER_EMAIL` (default `user@example.com`), `SEED_USER_PASSWORD` (no default; no dev user
without it).
CI, the Dockerfile `build` stage and tests set placeholder JWT secrets, because `prisma generate`
loads the config. The compose `api` service takes the secrets, `CLIENT_URL` and the `MAIL_*` /
`RESEND_API_KEY` values from the shell or `./.env` (default `MAIL_PROVIDER=log`).

**Local DB:** `docker compose up -d` starts `postgres:18-alpine` (user/password/db `lms`, port
5432, `pg_isready` healthcheck, named volume `postgres-data`), matching `DATABASE_URL` in
`.env.example`. A `.env` (copy of `.env.example`) must exist before `npm install`, because
`postinstall` runs `prisma generate`, which loads `prisma.config.js` → `src/config`, and config
exits when `DATABASE_URL` is missing. CI and Docker builds set `DATABASE_URL` in the environment
instead (a placeholder is enough for `prisma generate`, it doesn't connect).

**Docker** (`Dockerfile`, `.dockerignore`, `docker-compose.yml`):

- `Dockerfile`, two stages on `node:24-alpine` (`NODE_VERSION` build arg, matches `.nvmrc`):
  - `build`: `npm ci` with all deps and a placeholder `DATABASE_URL`, so `postinstall`
    (`prisma generate`) writes `src/generated/`. Only `package*.json`, `prisma.config.js`,
    `prisma/`, `src/config/` and `src/common/constants/` (imported by config) are copied first, so the install layer stays cached until deps
    or the schema change.
  - `runtime`: `npm ci --omit=dev --omit=optional --ignore-scripts` (`postinstall` needs the
    dev-only Prisma CLI, `prepare` needs husky), then `src/` plus `src/generated/` copied from
    `build`. `--omit=optional` is needed because `prisma` is an optional peer of
    `@prisma/client`: the lockfile marks the CLI tree `devOptional`, which `--omit=dev` alone
    keeps (~180MB). The only other optional runtime package is `pg-cloudflare` (Workers only).
    `NODE_ENV=production`, `PORT=3000`, files owned by root and the process runs as the
    `node` user, `tini` as PID 1 (forwards SIGTERM so the graceful shutdown runs),
    `HEALTHCHECK` with busybox `wget` on `/health` (liveness only, never the DB).
- `.dockerignore`: `node_modules`, `src/generated`, `.env*` (an image never contains a
  `.env`; config comes from the environment), tests, tooling configs, docs, Docker files.
- Compose: `docker compose up -d` still starts only `postgres`.
  `docker compose --profile full up -d --build` adds `migrate` (the `build` stage running
  `npx prisma migrate deploy`, one-shot) and `api` (the `runtime` stage, image `lms-server`,
  port 3000, `NODE_ENV=production`, `DATABASE_URL` pointing at the `postgres` service). `api`
  waits for a healthy `postgres` and a successful `migrate`. The runtime image has no Prisma
  CLI, so migrations never run from it.

**Tests** (`tests/`, §12):

- `vitest.config.js`: node environment, `tests/**/*.test.js`, `setupFiles: ['./tests/setup.js']`,
  `restoreMocks: true` (every `vi.spyOn` is undone after each test). Coverage: v8 provider over
  `src/**/*.js` minus `src/generated/` and `src/server.js`, `text`/`html`/`lcov` reporters into
  `coverage/` (git-ignored).
- `tests/setup.js`: overwrites (not defaults) `NODE_ENV=test`, `LOG_LEVEL=silent`,
  `API_PREFIX=/api/v1`, `CORS_ORIGINS=` (empty), `DB_SSL=false` and
  `DATABASE_URL=postgresql://lms:lms@localhost:5432/lms_test`, so a developer's `.env` never
  changes test results. Nothing connects to the DB unless a test does (the pool is lazy).
- Test files import `describe`/`it`/`expect`/`vi` from `vitest` explicitly (no globals) and use
  the `#…` aliases for source code.
- `tests/unit/`: `object.helper.test.js`, `pagination.helper.test.js`.
- `tests/integration/`: build the app with `({ app } = new App())` in `beforeEach` and drive it
  with Supertest. `health.test.js` mocks the shared instance with
  `vi.spyOn(database, 'isHealthy')`; `app.test.js` covers the 404 envelope, malformed JSON (400)
  and `X-Request-Id` (generated / echoed / replaced when invalid). No DB-backed tests yet.

**npm scripts:** `start` (`node src/server.js`), `dev` (`nodemon | pino-pretty`; nodemon
watches `src/` and `.env`, restarts with SIGTERM so the graceful shutdown runs), `lint`
(`eslint .`), `lint:fix`, `format` (`prettier --write .`), `format:check`, `db:generate`
(`prisma generate`), `db:migrate` (`prisma migrate dev`), `db:migrate:create`
(`prisma migrate dev --create-only`), `db:migrate:deploy` (`prisma migrate deploy`), `db:reset`
(`prisma migrate reset`), `db:seed` (`prisma db seed` → `node prisma/seed.js`, set in
`prisma.config.js` `migrations.seed`), `db:studio` (`prisma studio`), `postinstall` (`prisma generate`),
`test` (`vitest run`), `test:watch` (`vitest`), `test:coverage` (`vitest run --coverage`),
`docs:bruno` (`node scripts/generate-bruno.js`).
Prisma 7's `migrate dev` and `migrate reset` no longer run `generate` or the seed for you: run
`db:generate` yourself after them.

**Seed** (`prisma/seed.js`): refuses to run in production; creates the dev admin
(`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, name `Admin`, `accountType: admin`, email already
verified) and, when `SEED_USER_PASSWORD` is set, a dev user (`SEED_USER_EMAIL`, name
`Test User`, `accountType: user`, verified), through
`UserModule`'s service, skipping each if its email already exists. It can use the `#` aliases.

**Models & migrations** (`prisma/schema.prisma`, `prisma/migrations/`):

- `enum AccountType { user admin }` → Postgres type `account_type`.
- `enum AccountTokenType { email_verification password_reset }` → `account_token_type`.
- `User` → `users`: `id`, `email`, `passwordHash`, `name`, `accountType` (default `user`),
  `country`, `state`, `city`, `address`, `postalCode`, `countryCode`, `phoneNumber`, `isActive`
  (default true), `emailVerifiedAt`, `lastLoginAt`, timestamps, `deletedAt`. Indexes on `account_type` and
  `created_at`. Hand-written SQL: partial unique index `users_email_active_key` on `email` WHERE
  `deleted_at IS NULL`, CHECK `users_email_lowercase_check` (`email = LOWER(email)`), CHECK
  `users_phone_pair_check` (`country_code` and `phone_number` both null or both set).
- `RefreshToken` → `refresh_tokens` and `AccountToken` → `account_tokens` (see **Modules** →
  `auth`).
- `Loan` → `loans`: `id`, `userId`, `bookId` (FKs `Restrict`; users and books are only
  soft-deleted), `borrowedAt`, `dueAt`, `renewalCount` (SMALLINT, default 0), `returnedAt`
  (`null` = open), timestamps; not soft-deletable (it is the history). Indexes on `user_id`,
  `book_id`, `due_at`. Hand-written SQL: partial unique index `loans_book_open_key` on `book_id`
  WHERE `returned_at IS NULL` (one open loan per book), CHECK `loans_renewal_count_check`
  (0-3), CHECK `loans_due_after_borrow_check` (`due_at > borrowed_at`).
- `Fine` → `fines`: `id`, `userId`, `loanId` (unique: one fine per loan; FKs `Restrict`),
  `amount` (`Decimal(10,2)`, rupees), `paidAt` (`null` = unpaid), timestamps. Index on
  `user_id`. Hand-written SQL: CHECK `fines_amount_positive_check` (`amount > 0`). Created by a
  late return (`POST /loans/:id/return`); nothing pays them yet (module D part 3).
- `enum ReservationStatus { active collected cancelled expired }` → `reservation_status`.
- `Reservation` → `reservations`: `id`, `userId`, `bookId` (FKs `Restrict`), `status` (default
  `active`), `reservedAt`, `expiresAt`, `closedAt` (when it left `active`), timestamps; not
  soft-deletable (history). Indexes on (`user_id`, `status`) and `book_id`. Hand-written SQL:
  partial unique index `reservations_book_active_key` on `book_id` WHERE `status = 'active'`
  (one active reservation per book), CHECK `reservations_expires_after_reserved_check`
  (`expires_at > reserved_at`), CHECK `reservations_closed_at_status_check` (`closed_at` null
  exactly while `active`).
- `Book` → `books`: `id`, `title`, `author`, `isbn`, `publisher`, `publishedYear` (SMALLINT),
  `genre`, `description`, `isAvailable` (default true; one copy per book), timestamps,
  `deletedAt`. Indexes on `title` and `author`. Hand-written SQL: partial unique index
  `books_isbn_active_key` on `isbn` WHERE `deleted_at IS NULL`, CHECK `books_isbn_format_check`
  (`isbn ~ '^([0-9]{9}[0-9X]|[0-9]{13})$'`, normalized ISBN-10/13).
- Migrations: `20261201192332_create_users_table`, `20261203190000_create_refresh_tokens_table`,
  `20261205120000_add_email_verification` (adds `users.email_verified_at`, the
  `account_token_type` enum and `account_tokens`; hand-written backfill sets `email_verified_at =
created_at` for existing users so they aren't locked out). It was generated with
  `prisma migrate diff` (no database was running) and not yet applied anywhere.
  `20261208120000_create_books_table` (the `books` table and its hand-written index and CHECK)
  was written by hand in Prisma's output format and has since been applied cleanly with
  `npm run db:migrate`. `20261213113355_create_loans_and_fines_tables` (`loans`, `fines` and
  their hand-written indexes and CHECKs). `20261214070441_create_reservations_table` (the
  `reservation_status` enum, `reservations` and its hand-written index and CHECKs). With
  Prisma 7, `migrate dev` does not regenerate the client: run `npm run db:generate` after it.

**Editor:** repo-root `.vscode/settings.json` formats with Prettier and runs `eslint --fix` on
save. Auto-imports use the `#` aliases from `package.json` `imports` and end in `.js`
(`javascript.preferences.importModuleSpecifier: non-relative` +
`importModuleSpecifierEnding: js`). `server/jsconfig.json` (editor-only, `nodenext` resolution,
`checkJs: false`) is what lets VS Code read those aliases. `.vscode/extensions.json` recommends the ESLint, Prettier and EditorConfig extensions.
`.vscode/launch.json` has the debug configs: `server: dev` (`npm run dev` with the debugger
re-attaching on every nodemon restart; its `server: db up` task in `.vscode/tasks.json` starts
the compose `postgres` service first), `server: test current file` and `server: all tests`
(Vitest), and the compound `full stack: server + client`. All of these files are committed so
every developer gets the same setup.

**Deviations from the original plan:**

- DB access: **Prisma** replaces the originally planned Knex (decided 2026-11-29, before any DB
  code existed). §3–§9, §12.1, §13 and §14 have been rewritten for Prisma.
- Dev runner: the `pino-pretty` pipe lives in the `dev` script (`nodemon | pino-pretty`), not in
  `nodemon.json` `exec`. With the pipe inside `exec`, nodemon runs a shell and restart signals
  hit the shell instead of node, so the graceful shutdown would be skipped.
- Prisma generator: **`prisma-client-js`**, not the newer `prisma-client`. In Prisma 7.10 the
  `prisma-client` generator only emits `.ts` files, which §2 forbids; `prisma-client-js` still
  emits JavaScript. Re-check when upgrading Prisma: if `prisma-client-js` is removed and
  `prisma-client` still can't emit JS, stop and raise it (§3).
- `npm audit` reported a high-severity ReDoS in `effect@3.20.0`, pinned exactly by the Prisma
  CLI's `@prisma/config`. Fixed with an npm `overrides` entry (`"effect": "3.22.4"`, same major,
  past the advisory) so CI's `npm audit --audit-level=high` passes. Drop the override once Prisma
  depends on a fixed `effect`. Don't `npm audit fix --force` (that downgrades Prisma to 6).
- CI workflow: lives at the **repo root** (`lms/.github/workflows/ci.yml`), not in `server/`,
  because GitHub only reads workflows from the root. It runs every step in `server/` and only
  triggers on changes under `server/` or to the workflow itself.
- `user` module fields follow the developer's spec, not the first draft of §14.1: a single `name`
  (not `firstName`/`lastName`) and `accountType` `user`/`admin` (not `role` with
  `admin`/`instructor`/`student`), plus `country`, `state`, `address`, `countryCode` (phone
  dialing code), `phoneNumber`, and `city`/`postalCode` added as standard address fields.
  `req.user` is `{ id, accountType, sessionId }`. §14 has been updated.
- Email uniqueness: stored lowercase with a CHECK constraint plus a partial unique index on
  `email`, instead of a `LOWER(email)` index (§9). Same guarantee, but plain `email = $1`
  lookups can use the index.
- Auth building blocks (`TokenService`, `HashService`, `authenticate`/`authorize`, JWT/bcrypt
  env vars) were added with the `user` module, because its routes need them. The `auth` module
  (endpoints) came after.
- Email service: built together with the auth email flows (SETUP_REMAINING steps 20 and 4) in
  one change, since step 4 was its only user. Delivery goes through a provider interface; the
  first real provider is **Resend**, called with the built-in `fetch` instead of an SDK (no new
  dependency). `resend.provider.js` disables `n/no-unsupported-features/node-builtins` on that
  line: `fetch` is only labelled experimental before Node 21 and `engines` still allows 20.11,
  though the project runs on 24.
- API docs: the OpenAPI document is **written by hand** per module (`<module>.docs.js` with the
  `common/docs` builders), not generated from the joi schemas or from JSDoc comments. Joi→OpenAPI
  converters drop the custom rules (`passwordField` bytes, the phone pair, `.invalid(ref)`) and
  can't describe the error cases, which the docs must list. Limits, patterns and enums are read
  from the same constants the joi schemas use, so those can't drift. `swagger-ui-dist` depends on
  `@scarf/scarf` (install telemetry); its postinstall script is blocked by npm's install-script
  policy, so it never runs.
- Bruno collection: **generated** from the OpenAPI document (`scripts/generate-bruno.js`), not
  hand-written and not imported through the Bruno app or `@usebruno/cli`. One source of truth
  (`<module>.docs.js`), no new dependency, and the generator adds what an import can't: the
  token-capturing collection script, `{{refreshToken}}` in bodies and per-request docs with
  every error case. It replaced a git-ignored, hand-written Postman export.
- App order: `#registerLogging` runs **first**, before security and parsers (§8.6). Express skips
  normal middleware once a parser has called `next(err)`, so with logging after the parsers a
  malformed or oversized body would get no request id and no log line.

---

## 2. Non-negotiables

| Rule         | Detail                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language     | **JavaScript only. Never TypeScript** (no `.ts`, no `tsconfig`; the editor-only `jsconfig.json` is allowed). Use JSDoc for types.                                                                       |
| Modules      | **ES Modules** — `"type": "module"` in package.json, `import`/`export`, `.js` extensions in every import path.                                                                                          |
| Runtime      | Node.js LTS (>= 20.11, pinned in `.nvmrc`).                                                                                                                                                             |
| Database     | **PostgreSQL**.                                                                                                                                                                                         |
| Architecture | **Modular** — one folder per domain module that holds all of that module's files (§5).                                                                                                                  |
| Style        | **Class-based** for modules, controllers, services, repositories, shared services, errors and app/server bootstrap. Plain functions only for pure helpers, route factories, middleware and joi schemas. |
| Shared code  | Lives in `src/common/` under `utils/`, `helpers/`, `services/`, `constants/`, `middlewares/`, `base/`, `docs/` (§6).                                                                                    |

## 3. Chosen stack

Install each library only when its roadmap item is implemented.

| Concern        | Choice                                                                                                   | Notes                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| HTTP framework | `express` v5                                                                                             | v5 forwards rejected promises to the error handler — no `asyncHandler` wrapper or try/catch in controllers.                                                                                                                                                                                                                                                                                |
| DB access      | `prisma` (CLI, dev) + `@prisma/client` + `@prisma/adapter-pg` + `pg`                                     | ORM: `prisma/schema.prisma` is the source of truth, Prisma Migrate for migrations, Prisma Client for queries. Prisma 7 requires a driver adapter, so the client talks to Postgres through `@prisma/adapter-pg` (a `pg` pool). The generated client must be **JavaScript** (§2): use the `prisma-client-js` generator; if a future version can only generate TypeScript, stop and raise it. |
| Validation     | `joi`                                                                                                    | Env config and request validation.                                                                                                                                                                                                                                                                                                                                                         |
| Config         | `dotenv` + joi schema                                                                                    | Fail fast on invalid env.                                                                                                                                                                                                                                                                                                                                                                  |
| Logging        | `pino`, `pino-http`, `pino-pretty` (dev)                                                                 | Structured JSON logs.                                                                                                                                                                                                                                                                                                                                                                      |
| Security       | `helmet`, `cors`, `express-rate-limit`                                                                   |                                                                                                                                                                                                                                                                                                                                                                                            |
| Perf           | `compression`                                                                                            |                                                                                                                                                                                                                                                                                                                                                                                            |
| Auth           | `jsonwebtoken`, `bcryptjs`                                                                               | `bcryptjs` (pure JS) because npm install-script policy blocks native `bcrypt`.                                                                                                                                                                                                                                                                                                             |
| Email          | Resend HTTP API via built-in `fetch` (no library)                                                        | Behind `MailService` + a provider class per service (`common/services/mailProviders/`), chosen by `MAIL_PROVIDER`; `log` provider for dev/tests. Adding another provider (SES, Postmark, SMTP…) is one class.                                                                                                                                                                              |
| API docs       | `swagger-ui-express` (OpenAPI 3.0, hand-written per module)                                              | Swagger UI at `/docs`, document at `/docs/openapi.json` (§8.7). No spec generator: each module writes `<module>.docs.js` with the `common/docs` builders. The Bruno collection in `bruno/` is generated from the same document (`npm run docs:bruno`).                                                                                                                                     |
| Testing        | `vitest`, `supertest`                                                                                    | Vitest supports ESM natively.                                                                                                                                                                                                                                                                                                                                                              |
| Lint/format    | `eslint` (flat config), `@eslint/js`, `eslint-plugin-n`, `globals`, `eslint-config-prettier`, `prettier` |                                                                                                                                                                                                                                                                                                                                                                                            |
| Git hooks      | `husky`, `lint-staged`                                                                                   |                                                                                                                                                                                                                                                                                                                                                                                            |
| Dev runner     | `nodemon`                                                                                                |                                                                                                                                                                                                                                                                                                                                                                                            |

Don't add other libraries for anything this stack already covers. If a new library is needed,
explain why in the commit and add it to this table.

---

## 4. Target folder structure

```
server/
├── src/
│   ├── server.js                 # Process entry: connect deps, listen, graceful shutdown (class Server)
│   ├── app.js                    # class App — builds express app, NO side effects (no listen/connect)
│   ├── config/
│   │   └── index.js              # ONLY place that reads process.env; joi-validated, Object.freeze'd
│   ├── database/
│   │   └── index.js              # class Database — PrismaClient singleton, connect/isHealthy/transaction/disconnect
│   ├── common/
│   │   ├── base/                 # BaseRepository (+ other base classes if justified)
│   │   ├── constants/            # *.constants.js + index.js barrel
│   │   ├── docs/                 # OpenAPI builders (openapi.helper.js) + shared components/error cases
│   │   ├── helpers/              # *.helper.js — pure, stateless functions
│   │   ├── services/             # *.service.js — shared stateful classes (TokenService, HashService…)
│   │   ├── middlewares/          # *.middleware.js + index.js barrel
│   │   └── utils/                # ApiError.js, ApiResponse.js, logger.js
│   └── modules/
│       ├── index.js              # Module registry: instantiates modules + wires their dependencies
│       └── <moduleName>/         # one folder per domain (§5)
├── tests/
│   ├── setup.js                  # sets test env vars before anything imports config
│   ├── unit/
│   └── integration/
├── prisma/
│   ├── schema.prisma             # datasource, generator, all models (source of truth for the DB)
│   ├── migrations/               # generated by Prisma Migrate: YYYYMMDDHHmmss_verb_object/migration.sql
│   └── seed.js                   # dev/test only, idempotent
├── prisma.config.js              # Prisma CLI config; builds the DB URL from src/config (JS, never .ts)
├── scripts/
│   └── generate-bruno.js         # OpenAPI docs → Bruno collection (`npm run docs:bruno`)
├── bruno/                        # generated Bruno collection (committed, never hand-edited)
├── .env.example                  # every env var, with safe placeholder values
├── CLAUDE.md, README.md
└── tooling: package.json, jsconfig.json, eslint.config.js, .prettierrc.json, vitest.config.js, nodemon.json,
             .editorconfig, .nvmrc, .gitignore, .dockerignore, Dockerfile, docker-compose.yml,
             .husky/
(repo root) .github/workflows/ci.yml   # GitHub only reads workflows from the root
```

### Import aliases

Use Node **subpath imports** in `package.json` (no build tooling needed):

```json
"imports": {
  "#config/*": "./src/config/*",
  "#common/*": "./src/common/*",
  "#database/*": "./src/database/*",
  "#modules/*": "./src/modules/*",
  "#src/*": "./src/*"
}
```

- Use aliases to import across top-level folders, e.g. `import ApiError from '#common/utils/ApiError.js'`.
- Use relative `./x.js` imports inside a module's own folder.
- Never put `..` inside an alias path (Node rejects it). Use a relative path for root files like
  `prisma.config.js` or `prisma/seed.js`.

---

## 5. Module standard

Every domain feature is a folder in `src/modules/<moduleName>/`. File names use the module name
as a prefix:

```
modules/course/
├── course.module.js        # class CourseModule — composition root
├── course.routes.js        # export default function createCourseRouter(controller)
├── course.controller.js    # class CourseController — HTTP layer
├── course.service.js       # class CourseService — business logic
├── course.repository.js    # class CourseRepository extends BaseRepository — data access
├── course.validation.js    # joi schemas for params/query/body
├── course.constants.js     # Prisma model name, public `select`, sortable fields, messages
└── course.docs.js          # OpenAPI docs of every route (§8.7); the module sets `this.docs`
```

Optional files, added only when needed: `course.events.js`, `course.jobs.js`, `course.mapper.js`
(if the response shape differs from the row), and sub-folders for large modules.

### 5.1 Layer responsibilities

| Layer          | May do                                                                                                   | Must NOT do                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Routes**     | Map path + method → middleware chain → controller handler                                                | Contain logic                                                                     |
| **Controller** | Read `req.validated.*` / `req.user`, call **one** service method, respond via `ApiResponse`              | Query DB, apply business rules, try/catch, read `req.body`/`req.query` directly   |
| **Service**    | Business rules, orchestration, transactions, throw `ApiError`                                            | Touch `req`/`res`, call Prisma Client directly, import another module's internals |
| **Repository** | All Prisma Client calls (and any `$queryRaw`) for its model                                              | Business rules, throw HTTP errors                                                 |
| **Module**     | Instantiate repository → service → controller → router; expose `path`, `router`, `service`, `repository` | Logic                                                                             |

Dependencies go **one way**: routes → controller → service → repository → database.

### 5.2 Templates

**Module**: the composition root. Dependencies are passed to constructors, never imported
inside services:

```js
// course.module.js
import CourseController from './course.controller.js';
import CourseRepository from './course.repository.js';
import createCourseRouter from './course.routes.js';
import CourseService from './course.service.js';

export default class CourseModule {
  path = '/courses';

  /** @param {{ userModule?: import('#modules/user/user.module.js').default }} deps */
  constructor(deps = {}) {
    this.repository = new CourseRepository();
    this.service = new CourseService({ courseRepository: this.repository });
    this.controller = new CourseController({ courseService: this.service });
    this.router = createCourseRouter(this.controller);
    this.docs = courseDocs; // import courseDocs from './course.docs.js' (§8.7)
  }
}
```

**Controller**: handlers are **arrow-function class fields**, so `this` stays bound when they
are passed to the router:

```js
export default class CourseController {
  constructor({ courseService }) {
    this.courseService = courseService;
  }

  getById = async (req, res) => {
    const course = await this.courseService.getById(req.validated.params.id);
    return ApiResponse.ok(res, course, COURSE_MESSAGES.FETCHED);
  };
}
```

**Service**:

```js
export default class CourseService {
  /** @param {{ courseRepository: import('./course.repository.js').default }} deps */
  constructor({ courseRepository }) {
    this.courseRepository = courseRepository;
  }

  async getById(id) {
    const course = await this.courseRepository.findById(id);
    if (!course) throw ApiError.notFound(COURSE_MESSAGES.NOT_FOUND);
    return course;
  }
}
```

**Repository**:

```js
export default class CourseRepository extends BaseRepository {
  constructor() {
    super(COURSE_MODEL, { softDelete: true, select: COURSE_PUBLIC_SELECT });
  }
  // add model-specific queries here; every method takes optional `tx` as its LAST argument
}
```

**Routes**:

```js
export default function createCourseRouter(controller) {
  const router = Router();
  router.get('/:id', validate({ params: courseIdParams }), controller.getById);
  return router;
}
```

**Registry**: `src/modules/index.js` instantiates modules in dependency order and splits them
into `rootModules` (mounted at `/`, e.g. health) and `apiModules` (mounted under `API_PREFIX`).
Modules depend on each other **only** through the registry, e.g.
`new EnrollmentModule({ courseModule, userModule })`, and then use `courseModule.service`.
Avoid circular module dependencies. If two modules need each other, move the shared logic into a
third module or into `common/services`.

---

## 6. Common layer (`src/common/`)

| Folder         | What goes here                                                          | Form                                                                      | Examples                                                                                        |
| -------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `base/`        | Abstract building blocks that modules extend                            | Classes                                                                   | `BaseRepository`                                                                                |
| `constants/`   | Shared constant values, all `Object.freeze`d, re-exported by `index.js` | `*.constants.js`                                                          | `HTTP_STATUS`, `ERROR_CODES`, `ROLES`, `PAGINATION`, `SORT_ORDER`, `REQUEST_ID_HEADER`          |
| `helpers/`     | **Pure** functions with no I/O and no state                             | `*.helper.js`, named exports                                              | `getPaginationParams`, `buildPaginationMeta`, `pick`, `omit`                                    |
| `services/`    | Shared, **stateful/configured** capabilities used by many modules       | `*.service.js` — export the **class** (named) and a **default singleton** | `TokenService`, `HashService`, later `MailService`, `StorageService`, `CacheService`            |
| `middlewares/` | Cross-cutting Express middleware, re-exported by `index.js`             | `*.middleware.js`                                                         | `requestId`, `validate`, `authenticate`, `authorize`, rate limiters, `notFound`, `errorHandler` |
| `utils/`       | Core primitives every layer uses                                        | Classes / singletons                                                      | `ApiError`, `ApiResponse`, `logger`                                                             |
| `docs/`        | OpenAPI builders and the components/error cases shared by module docs   | `openapi.helper.js` (pure builders), `openapi.components.js` (data)       | `operation`, `successResponse`, `errorCase`, `COMMON_COMPONENTS`, `ADMIN_TOKEN_ERRORS`          |

Rules:

- Code used by only one module stays in that module. Move it to `common/` once a **second**
  module needs it.
- `common/` never imports from `modules/`.
- Shared services take their config through the constructor (with defaults from `config`), so
  tests can create them with other settings.

### 6.1 BaseRepository contract

```
constructor(modelName, { softDelete = false, select, database = <shared instance> })
model(tx?)                  -> Prisma model delegate: (tx ?? database.client)[modelName]
scope(where = {})           -> adds { deletedAt: null } when softDelete
findById(id, tx?)
findOne(where, tx?)
findAndCount({ where, limit, offset, orderBy }, tx?) -> { rows, total }  (findMany + count together)
create(data, tx?)           -> returns the created record (using `select`)
updateById(id, data, tx?)   -> returns the updated record, or null if missing / soft-deleted
deleteById(id, tx?)         -> soft delete (sets deletedAt) or hard delete; returns boolean
exists(where, tx?)          -> boolean
```

`modelName` is the Prisma Client delegate name (camelCase, e.g. `'course'`). `select` is
required (non-empty) and `database` is only overridden in tests. A missing `orderBy` in
`findAndCount` means `[{ createdAt: 'desc' }, { id: 'desc' }]`. "Not found" is `null`/`false`,
never an error.

Repositories accept and return **camelCase**. Columns are **snake_case**. Prisma handles the
mapping in `schema.prisma` (`@map` / `@@map`, §9), so no manual row mapping is needed. `select`
is the whitelist of fields that may be returned, so secrets (for example `passwordHash`) must
never be in it. Always pass `select` explicitly: Prisma returns every scalar field by default.
Never read soft-deleted rows outside `scope()`.

### 6.2 ApiError

`class ApiError extends Error` with `statusCode`, `code` (from `ERROR_CODES`), optional `details`,
optional `cause` (native `Error` cause; logged, never sent), `isOperational = true`. Constructor:
`new ApiError(statusCode, message, { code, details, cause, isOperational })`. Static factories:
`badRequest`, `validation(details)`, `unauthorized(msg, code)`, `forbidden`, `notFound`, `conflict`,
`internal(msg, cause)`. `internal` sets `isOperational = false` (an unexpected failure, not an
expected client error).

### 6.3 ApiResponse

Static methods `send(res, { statusCode, message, data, meta })`, `ok(res, data, message, meta)`,
`created(res, data, message)`, `noContent(res)`.

---

## 7. Coding conventions

### Naming

| Thing                     | Convention                                              | Example                                                  |
| ------------------------- | ------------------------------------------------------- | -------------------------------------------------------- |
| Module folder             | camelCase singular                                      | `course/`, `courseSection/`                              |
| Module files              | `<module>.<role>.js`                                    | `course.service.js`                                      |
| Common files              | `<name>.<role>.js`                                      | `pagination.helper.js`, `auth.middleware.js`             |
| Class files in utils/base | PascalCase                                              | `ApiError.js`, `BaseRepository.js`                       |
| Prisma models             | PascalCase singular, `@@map` to plural snake_case table | `model Course { … @@map("courses") }`                    |
| Classes                   | PascalCase + role suffix                                | `CourseService`, `CourseRepository`                      |
| Functions / variables     | camelCase                                               | `getPaginationParams`                                    |
| Constants                 | UPPER_SNAKE_CASE, `Object.freeze`                       | `COURSE_MESSAGES`                                        |
| joi schemas               | camelCase + part suffix                                 | `createCourseBody`, `courseIdParams`, `listCoursesQuery` |
| Private class members     | native `#private`                                       | `#client`                                                |

### General

- `const` by default. No `var`. Use `===` only. Prefer early returns.
- Use `async/await`. No callbacks or `.then` chains. Run independent awaits together with
  `Promise.all`.
- Do not write `try/catch` just to log and rethrow. Let errors reach the error handler. Catch only
  when you can recover or need to translate the error.
- No magic strings or numbers. Put them in constants.
- Document public class methods with JSDoc (parameter types instead of TypeScript). Comments
  explain **why**, not what.
- `console.*` is forbidden (ESLint error). Use `logger` or `req.log`.
- Formatting comes from Prettier: single quotes, semicolons, trailing commas, width 100,
  2 spaces, LF line endings.

---

## 8. Cross-cutting behaviour standards

### 8.1 Configuration

- `src/config/index.js` is the **only** file that reads `process.env`. It validates with joi.
  On failure it writes a readable error to stderr and runs `process.exit(1)`. It exports a
  frozen, grouped object (`config.db.host`, `config.auth.accessSecret`, …) plus
  `isProduction` / `isTest`.
- Every new env var is added to the joi schema **and** to `.env.example` in the same commit.
- Env vars already set in the shell win over `.env` (dotenv never overrides). The schema uses
  `.unknown(true)` because `process.env` holds unrelated variables; only declared keys are
  copied into `config`.
- `process.exit(1)` is allowed in exactly two places: here, and the forced-exit timer in
  `Server#shutdown` (§8.6). Each carries an inline `eslint-disable-next-line n/no-process-exit`
  with the reason. Everywhere else, set `process.exitCode` and let the event loop drain.
- Secrets have no defaults. JWT secrets must be at least 32 characters.

### 8.2 Error handling

- One global `errorHandler` middleware (registered last) plus a `notFound` middleware before it.
- It turns every error into an `ApiError`:
  - `ApiError` → as is
  - `Prisma.PrismaClientKnownRequestError` codes → `P2002` (unique) → 409, `P2003` (foreign
    key) → 409, `P2025` (record not found) → 404, `P2000` (value too long) → 400, `P2023`
    (malformed id/data) → 400. For `P2010` (raw query failed) use the Postgres code in
    `meta.code`: `23505`/`23503` → 409, `23502`/`22P02` → 400.
  - `PrismaClientValidationError` is a programming error → masked 500
  - body-parser `entity.parse.failed` → 400 "Malformed JSON body", `entity.too.large` → 413
  - anything else → masked 500 (`INTERNAL_ERROR`). The original error is kept as `cause`.
- The stack trace (of `cause` when there is one) is included in the response as
  `error.stack` **only** for 5xx errors outside production.
- Do not log the error a second time. Set `res.err` so pino-http writes it on the single
  per-request log line.
- `process.on('unhandledRejection' | 'uncaughtException')` logs at `fatal` level, then shuts
  down gracefully with exit code 1.

### 8.3 Response envelope

```json
// success
{ "success": true, "message": "Courses fetched successfully", "data": [], "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0, "hasNextPage": false, "hasPrevPage": false } }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [{ "location": "body", "field": "email", "message": "Invalid email" }] }, "requestId": "uuid" }
```

`error.code` values are stable and machine-readable (from `ERROR_CODES`). Clients branch on
`code`, never on `message`.

### 8.4 Validation

- Every route that takes input uses `validate({ params, query, body })` with joi schemas from
  `<module>.validation.js`.
- Validated and coerced values go on `req.validated.{params,query,body}`. Controllers read
  **only** from there. In Express 5, `req.query` is read-only.
- Validate with `{ abortEarly: false, stripUnknown: true, convert: true }`. Collect every
  `error.details` entry into `details[]` (`field` from `path.join('.')`) and return 422
  `VALIDATION_ERROR`.
- Unknown keys are stripped (`stripUnknown: true`; Joi rejects them by default). Never trust
  client fields like `role`, `id`, `createdAt`.

### 8.5 Logging

- pino JSON logs with `level`, ISO `time`, `service`, `env` on every line. Use `pino-pretty`
  only in dev.
- `requestId` middleware: reuse an incoming `X-Request-Id` if it matches `^[\w-]{1,128}$`,
  otherwise generate a UUID. Echo it in the response header and use it as pino-http's `req.id`.
- Request log level: 5xx → `error`, 4xx → `warn`, others → `info`. Do not auto-log `/health`.
- Redact `authorization`, `cookie`, `password`, `passwordHash`, `password_hash`, `token`,
  `accessToken`, `refreshToken`.
- Logging is `silent` when `NODE_ENV=test`.

### 8.6 App & server bootstrap

- `class App`: private `#registerLogging → #registerSecurity → #registerParsers →
#registerRoutes → #registerErrorHandling`. Logging is first so requests rejected by a parser
  still get a request id and a log line. Exposes `this.app`. No listen, no DB connect.
- `class Server`: `start()` connects the DB (`database.connect()` → `$connect()`), then listens.
  `shutdown(signal)` is idempotent: it stops accepting connections, disconnects Prisma
  (`$disconnect()`), and force-exits after `SHUTDOWN_TIMEOUT_MS`
  (10s, timer `unref()`'d). Handles SIGINT and SIGTERM. A clean shutdown sets
  `process.exitCode` instead of calling `process.exit()`, so pending log writes flush. A failed
  `start()` (e.g. port in use) logs `fatal` and shuts down with exit code 1.
- Set `keepAliveTimeout = 65s` and `headersTimeout = 66s`, slightly above typical load-balancer
  idle timeouts.

### 8.7 API documentation (Swagger / OpenAPI)

The docs at `/docs` must always match the code. **Whenever a route is added, removed or changed,
update the module's `<module>.docs.js` in the same task, without being asked.** That includes a
new or renamed field, a changed limit/pattern/default, a new enum value, a new status or error
case, a changed message, and a changed auth requirement. A new module adds `<module>.docs.js`,
sets `this.docs` in its module class and is added to `documentedRootModules` /
`documentedApiModules` in the registry (startup throws otherwise).

Each `<module>.docs.js` default-exports `Object.freeze({ tag: { name, description }, schemas?,
paths })`. `paths` keys are relative to the module's mount path in OpenAPI form (`/`, `/me`,
`/{id}`); each method is built with `operation()` from `#common/docs/openapi.helper.js`. For
every route document:

- **Auth**: `auth: DOCS_AUTH.BEARER` for any route behind `authenticate` /
  `authenticateAllowUnverified` (shows the lock and uses the "Authorize" token at the top), else
  `DOCS_AUTH.NONE`. Say in `description` who may call it (admin only, unverified allowed, …).
- **Every input field** with its type and rules: `pathParam()` / `queryParam()` for params,
  `requestBody({ schema, example })` for bodies. Copy each joi rule: `required`, `minLength`/
  `maxLength`, `minimum`/`maximum`, `pattern` (`REGEX.source`), `format` (`email`, `uuid`,
  `date-time`, `password`), `default`, `nullable`. Read limits, patterns and values from the
  module's constants, never retype them.
- **Fixed value lists as `enum`** (built from the constants, e.g. `[...ACCOUNT_TYPE_VALUES]`,
  `Object.values(SORT_ORDER)`, `Object.keys(*_SORTABLE_FIELDS)`), so Swagger UI shows a
  dropdown. Booleans get a true/false dropdown on their own.
- **The output structure with an example**: `successResponse({ description, message,
dataSchema, data, meta? })` with the real `message` constant, a `dataSchema` (reusable shapes
  go in the module's `schemas` and are referenced with `schemaRef('Name')`) and a realistic
  `data` example; `noContentResponse()` for 204.
- **Every failure** as `errors`: start from the common lists (`API_ERRORS` or
  `AUTH_LIMITED_API_ERRORS` for `/api` routes, `BODY_ERRORS` when the route reads a body, and
  `TOKEN_ERRORS` / `VERIFIED_TOKEN_ERRORS` / `ADMIN_TOKEN_ERRORS` matching its middlewares), then
  add one `errorCase()` per `ApiError` the service can throw (real code and message constant, a
  `summary` saying when it happens, `details` when sent) and `validationCase()` examples with the
  real joi messages (`location`, `field`, `message`).

After a change, start the app and open `/docs` (or fetch `/docs/openapi.json`) to check the
route renders, then mention the docs update in the reply. Also update the README API table.

**Then regenerate the Bruno collection, without being asked:** `npm run docs:bruno`, and ship the
changed `bruno/` files in the same task (a new route appears as a new `.bru` file, a removed one
disappears). The collection is built from the OpenAPI document only, so it is correct exactly
when the `<module>.docs.js` is: never edit `bruno/` by hand. Things the docs feed into Bruno:
`summary` (request name and file name, unique per tag), the JSON `example` of `requestBody()`
(the request body), param `default` (enabled query param) / `example` (path param value). If a
route needs something the generator doesn't produce (e.g. another variable captured from a
response), extend `scripts/generate-bruno.js` and update the Bruno entry in §1.

---

## 9. Database standards (PostgreSQL + Prisma)

- **`prisma/schema.prisma` is the source of truth.** Schema changes happen only through Prisma
  Migrate: edit the schema, then `npm run db:migrate -- --name verb_object` (e.g.
  `create_courses_table`). Commit the schema change and the generated migration folder together.
- Never edit a migration that has already run in a shared environment. Add a new one. Never use
  `prisma db push` outside throwaway local experiments. Production and CI use
  `prisma migrate deploy`.
- Some things the Prisma schema can't express: partial unique indexes, `LOWER(col)` indexes and
  `CHECK` constraints. For these, create the migration with `--create-only`, add the SQL by hand
  to `migration.sql`, then apply it. Leave a `///` comment on the model saying the constraint
  lives in SQL.
- The generated client is a build artifact. It is git-ignored and regenerated with
  `prisma generate` (run automatically by `postinstall`).
- Naming: models PascalCase singular with `@@map("plural_snake_case")`. Fields camelCase with
  `@map("snake_case")`. Booleans use an `is`/`has` prefix. Timestamps use an `At` suffix and
  `@db.Timestamptz(6)`.
- Every model has:
  - `id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid`
  - `createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)`
  - `updatedAt DateTime @default(now()) @updatedAt @map("updated_at") @db.Timestamptz(6)`
  - `deletedAt DateTime? @map("deleted_at") @db.Timestamptz(6)` when the entity is
    soft-deletable (the default for business entities)
- Relations: FK fields are `<entity>Id String @map("<entity>_id") @db.Uuid`, and the relation
  has an explicit `onDelete`. Add `@@index([<entity>Id])` for every FK.
- On soft-delete models, uniqueness uses **partial unique indexes**
  (`... WHERE deleted_at IS NULL`), written by hand in SQL. Case-insensitive uniqueness either
  stores the value normalized (lowercase) with a `CHECK (col = LOWER(col))` and indexes `col`
  (preferred, used for `users.email`), or uses a `LOWER(col)` index, also in SQL. Prisma `@unique` is only for columns that are unique across every
  row, deleted ones included.
- Enum-like columns use a Prisma `enum` (a native Postgres enum, with `@@map` to a snake_case
  type name). Mirror the values in a constants file for joi schemas and role checks.
- Money uses `Decimal @db.Decimal(p, s)`, never `Float`. Store all times in UTC.
- Multi-statement writes go in `database.transaction(async (tx) => …)`, which wraps
  interactive `$transaction`. Pass `tx` to every repository call inside it.
- Sorting and filtering fields from user input are **whitelisted** through a
  `*_SORTABLE_FIELDS` map before they reach `orderBy`/`where`. Prefer Prisma Client queries. Write
  raw SQL only with tagged `$queryRaw`/`$executeRaw` templates, which are parameterized. Never use
  `$queryRawUnsafe`/`$executeRawUnsafe` with user input.
- Seeds live in `prisma/seed.js` and run with `npm run db:seed`. They are for dev and test only
  and idempotent (use `upsert`).
- Connection settings come from config: `DATABASE_URL`, pool size `DB_POOL_MAX`, and SSL
  `DB_SSL`. `class Database` passes them to the `PrismaPg` driver adapter; `prisma.config.js`
  gives the CLI `config.db.url`. Nothing else builds a PrismaClient or reads the URL.

---

## 10. API design standards

- Versioned prefix from config: `API_PREFIX=/api/v1`. Infrastructure endpoints (`/health`,
  `/health/ready`) are unversioned at the root.
- Resources are **plural nouns**, kebab-case: `/courses`, `/course-sections/:id`. Nest at most
  one level: `/courses/:courseId/lessons`.
- Methods: `GET` read, `POST` create (201), `PATCH` partial update (200), `PUT` full replace
  (rarely), `DELETE` (204, no body).
- Status codes: 400 malformed, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict,
  422 validation, 429 rate limited, 500 unexpected, 503 dependency down.
- JSON fields are **camelCase** in both requests and responses.
- Lists use offset pagination: `?page=1&limit=20` (default 20, max 100), `?sortBy=createdAt&sortOrder=desc`,
  `?search=`, plus filters by field. Responses include `meta` (see §8.3).
- Self-service routes use `/me` (e.g. `/users/me`) and are declared **before** `/:id` routes.
- IDs in paths are UUIDs, validated with `Joi.string().uuid()`.

---

## 11. Security standards

- `helmet()`, `app.disable('x-powered-by')`, `trust proxy = TRUST_PROXY_HOPS` (default `1`: the
  client's nginx; `2` when deployed behind an edge proxy too). Must equal the real number of
  proxies: higher lets clients spoof `req.ip`, lower makes everyone share the proxy's IP.
- CORS uses an allowlist from `CORS_ORIGINS` (comma-separated exact origins). An empty list
  means CORS is off. `*` is rejected by config. Credentials are not enabled (auth uses Bearer
  tokens, not cookies). `X-Request-Id` is exposed to browser clients.
- Body limit is `1mb` for JSON and urlencoded bodies.
- A global API rate limiter applies (`RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`), plus a
  **stricter limiter on credential endpoints**. Limiters are skipped in tests. Use the standard
  `RateLimit` headers.
- Never return secrets. Exclude them from the repository `select`. Use a separate explicit method
  (e.g. `findByEmailWithPassword`) when a secret is needed internally.
- Use parameterized queries only (Prisma Client or tagged `$queryRaw`; never `*Unsafe` with
  user input).
- Dependencies: run `npm audit` in CI and keep the lockfile committed.
- Never commit `.env` files. `.env.example` holds placeholders only.

---

## 12. Testing standards

> Tests are written **only when explicitly requested** (see §0). The rules below apply at that
> point.

- Vitest + Supertest. `tests/setup.js` (in `vitest.config.js` `setupFiles`) sets
  `NODE_ENV=test` and the required env vars **before** config is imported.
- **Unit tests** (`tests/unit/<name>.test.js`): services and helpers, with dependencies mocked
  and injected through constructors (`new CourseService({ courseRepository: mockRepo })`).
- **Integration tests** (`tests/integration/`): `const { app } = new App()` driven by Supertest.
  Tests that don't need the DB mock `database.isHealthy` and similar. DB-backed tests use a
  separate `lms_test` database and clean up after themselves.
- When tests are requested for a service method or endpoint, cover the success path and the
  main failure paths (404/409/401/403/422).
- Use `BCRYPT_SALT_ROUNDS=4` in tests to keep them fast.
- `npm run lint` (and `npm test`, once tests exist) must pass before a commit.

### 12.1 Standard npm scripts

```
start, dev, lint, lint:fix, format, format:check, test, test:watch, test:coverage,
db:generate (prisma generate), db:migrate (prisma migrate dev),
db:migrate:create (prisma migrate dev --create-only), db:migrate:deploy (prisma migrate deploy),
db:reset (prisma migrate reset), db:seed (prisma db seed), db:studio (prisma studio),
docs:bruno (node scripts/generate-bruno.js — regenerate bruno/ from the OpenAPI docs),
postinstall (prisma generate), prepare (cd .. && husky server/.husky || true — the git root is
the parent folder, so hooks live in server/.husky; `|| true` keeps installs without husky/git working)
```

Prisma Migrate has no `down` migrations. To undo a change locally, use `db:reset`. In shared
environments, add a new migration that reverses it.

---

## 13. Setup roadmap (to be implemented incrementally)

Suggested order: each item is one commit (`chore:` / `feat:`). Tick `[x]` when done.

- [x] **1. Project init**: `package.json` (`"type": "module"`, `engines`, `imports` aliases,
      `private: true`), `.nvmrc`, `.editorconfig`, `.gitignore`.
- [x] **2. Lint & format**: ESLint flat config (`@eslint/js` recommended, `eslint-plugin-n`
      flat/recommended-module, `globals.node`, `eslint-config-prettier`). Rules:
      `no-console: error`, `no-unused-vars` with `argsIgnorePattern: '^_'`, `prefer-const`, `eqeqeq`, `no-var`,
      `object-shorthand`. Prettier config + ignore file.
- [x] **3. Config**: `dotenv` + joi-validated `src/config/index.js`, `.env.example` (§8.1).
- [x] **4. Logger**: `common/utils/logger.js` (pino with redaction, §8.5).
- [x] **5. Core utils & constants**: `ApiError`, `ApiResponse`, `constants/` (HTTP_STATUS,
      ERROR_CODES, app constants) with barrel `index.js`.
- [x] **6. App & server bootstrap**: `class App`, `class Server` with graceful shutdown,
      `nodemon.json`, `dev` (`nodemon | pino-pretty`)/`start` scripts (§8.6).
- [x] **7. Core middlewares**: `requestId`, pino-http, `notFound`, `errorHandler` (§8.2),
      helmet, cors, compression, body limits.
- [x] **8. Database**: `prisma` + `@prisma/client` (+ driver adapter if required),
      `prisma/schema.prisma` (datasource + JS generator, no models yet), `prisma.config.js`,
      `class Database`, `db:*` + `postinstall` scripts, generated client in `.gitignore`,
      `docker-compose.yml` with Postgres (healthcheck, named volume). First check the current
      Prisma docs for the plain-JS + ESM setup (generator, config file, adapter).
- [x] **9. Base layer**: `BaseRepository` (§6.1), `helpers/object.helper.js` (`pick`, `omit`),
      `helpers/pagination.helper.js`, `PAGINATION`/`SORT_ORDER` constants.
- [x] **10. Validation middleware**: joi-based `validate()` writing to `req.validated` (§8.4).
- [x] **11. Module registry + health module**: `modules/index.js` (`rootModules`/`apiModules`),
      `modules/health/` with `/health` (liveness) and `/health/ready` (DB check, 503 when down).
- [x] **12. Rate limiting**: global API limiter + `authRateLimiter` preset (§11).
- [x] **13. Testing** _(only when the developer asks for it)_: Vitest config,
      `tests/setup.js`, first unit test (helpers) and integration tests (health, 404, malformed
      JSON, request id).
- [x] **14. Git hooks**: husky + lint-staged (`*.js` → eslint --fix + prettier; json/md/yml →
      prettier). The `pre-commit` hook is shared with `client/`: it runs each
      app's lint-staged only when that app has staged files.
- [x] **15. Docker**: multi-stage `Dockerfile` (node alpine, `npm ci --omit=dev`, non-root `node`
      user, `tini`, HEALTHCHECK on `/health`), `.dockerignore`, `api` service in compose under a
      `full` profile.
- [x] **16. CI**: `.github/workflows/ci.yml` — `npm ci`, lint, format:check, test (and
      `npm audit --audit-level=high`).
- [x] **17. README**: quick start, scripts table, API table, link to this file.

Later / optional infra (add when needed): ~~OpenAPI/Swagger docs~~ (done: `/docs`, see §1 and
§8.7), ~~Bruno collection~~ (done: generated from the docs, `npm run docs:bruno`), request timeout middleware,
caching (Redis) as `common/services/cache.service.js`, background jobs/queue, ~~email service~~
(done: `MailService`, see §1), file storage service, metrics (`/metrics`, Prometheus), tracing (OpenTelemetry).

---

## 14. Future domain modules: standards to apply when added

These are **not** to be built until requested. When they are, follow §5 and the specifics below.

### 14.1 `user` module (done, see §1 **Modules**)

- Model `User` → table `users`: `id`, `email`, `passwordHash`, `name`, `accountType` (Prisma
  `enum AccountType { user admin }`, default `user`), `country`, `state`, `city`, `address`,
  `postalCode`, `countryCode` (dialing code), `phoneNumber`, `isActive` (default true),
  `lastLoginAt`, timestamps, `deletedAt`. Email is stored lowercase (CHECK) with a partial unique
  index `WHERE deleted_at IS NULL`, hand-written in the migration SQL (§9).
- `ACCOUNT_TYPES` / `ACCOUNT_TYPE_VALUES` in `common/constants/accountType.constants.js`,
  matching the Prisma enum.
- `USER_PUBLIC_SELECT` excludes `passwordHash`. `UserRepository` has `findByEmail`,
  `emailExists`, and `list` with case-insensitive search over name and email (`contains` +
  `mode: 'insensitive'`). The auth module adds `findByEmailWithPassword` / `findByIdWithPassword` (internal use
  only), `updatePassword` and `touchLastLogin` when it needs them.
- Email schema: `Joi.string().trim().lowercase().email().max(255)`. Password schema: 8+ chars,
  at most 72 bytes (bcrypt limit), lowercase + uppercase + digit.
- Routes: `GET/PATCH /users/me` (any authenticated user; profile fields only), plus admin-only
  `GET /users`, `POST /users`, `GET/PATCH/DELETE /users/:id` (soft delete).
- A seed creates a dev admin.

### 14.2 `auth` module

- Already in place (added with the `user` module): `TokenService`, `HashService`,
  `authenticate`/`authorize`, the `auth` config group and env vars, `TOKEN_EXPIRED`/`TOKEN_INVALID`.
  The module and its register/login/refresh endpoints below are done (see §1 **Modules**).
- Depends on `userModule` through the registry (`new AuthModule({ userModule })`).
- Shared `common/services/token.service.js` (`TokenService`): separate access and refresh
  secrets and expiries from config, a `type` claim (`access`/`refresh`) checked on verify, issuer
  `lms-server`. It maps `TokenExpiredError` → 401 `TOKEN_EXPIRED` and others → 401
  `TOKEN_INVALID`. `generateAuthTokens(user)` returns
  `{ accessToken, refreshToken, tokenType: 'Bearer', expiresIn }`.
- Shared `common/services/hash.service.js` (`HashService`) wraps `bcryptjs` with
  `BCRYPT_SALT_ROUNDS`.
- Middlewares `authenticate` (Bearer access token → `req.user = { id, accountType, sessionId,
emailVerified }`) and
  `authorize(...accountTypes)` (403 if the account type is not allowed) in `common/middlewares/auth.middleware.js`.
- `POST /auth/register` always creates a `user` account and ignores any `accountType` sent.
  `POST /auth/login` runs a bcrypt compare even when the user doesn't exist (with a cached dummy
  hash), so timing doesn't reveal whether an email is registered. It returns the same 401
  `INVALID_CREDENTIALS` for an unknown email or a wrong password, 403 for an inactive account, and
  updates `last_login_at`. `POST /auth/refresh` checks the user still exists and is active.
- Apply `authRateLimiter` to register and login.
- Refresh tokens are stored hashed (SHA-256) in `refresh_tokens`, grouped in families (one per
  login, id = access token `sid`). Refresh rotates; a reused revoked token revokes its family.
  `POST /auth/logout` revokes the family; changing the password revokes every other family.
- Email verification and password reset (done, see §1 **Modules** → `auth`): one-time link
  tokens stored hashed in `account_tokens`; unverified accounts get a 3-day sign-in grace period
  with restricted (`ev: false`) access tokens; `authenticate` requires a verified email by
  default, `authenticateAllowUnverified` is the opt-out. Reset revokes every session. Emails go
  through `MailService`.

### 14.3 Library domain modules (expected)

LMS here is a library management system. The modules, their parts and the library rules (loan
length, renewals, borrow limit, fines, reservations) are listed in `SETUP_REMAINING.md`: `book`,
`borrow`, `reservation`, borrowing history and fines, and `payment` (coming soon). Each module
gets its own branch (`feat/<module>-module`) and one commit per part. Each follows §5. Role
checks with no per-record logic (e.g. book management is admin only) use `authorize()` in the
routes, as the `user` module does; ownership checks (e.g. a user returning their own loan) go in
the **service**. Admin user
management is already covered by the `user` module. Schemas come from the developer before each
module is built.

---

## 15. Git & commits

- **Claude never runs `git commit` or `git push`** (see §0). At the end of a task, Claude
  suggests the commit message and the developer commits and pushes.
- Branch per feature (`feat/<name>`, `chore/<name>`). Never commit directly to `main`.
- **Conventional Commits**: `feat:`, `fix:`, `chore:`, `refactor:`, `test:`, `docs:`, `ci:`,
  e.g. `chore: add eslint and prettier setup`.
- Each commit is small, builds, and passes lint (and tests, if any exist). It includes the
  matching updates to this file (§1, §3, §13 and any affected standards) and to the module's
  `<module>.docs.js` (§8.7) for whatever it changed (see §0.1).
- Never commit `.env`, secrets, `node_modules`, or `coverage/`.
