# Remaining setup

Setup steps still to do for the LMS server, in the order to do them. Each step is one commit.
Full details for each step are in [CLAUDE.md §13](CLAUDE.md#13-setup-roadmap-to-be-implemented-incrementally).

**When a step is finished, delete it from this file in the same commit.** Don't renumber the
others, so the numbers keep matching CLAUDE.md §13. When the list is empty, setup is done.

## Steps

1. **Project init**: `package.json` (`"type": "module"`, `engines`, `imports` aliases,
   `private: true`), `.nvmrc`, `.editorconfig`, `.gitignore`.
2. **Lint & format**: ESLint flat config (`@eslint/js`, `eslint-plugin-n`, `globals.node`,
   `eslint-config-prettier`), plus Prettier config and ignore file.
3. **Config**: `dotenv` + Joi-validated `src/config/index.js`, `.env.example`.
4. **Logger**: `common/utils/logger.js` (pino with redaction).
5. **Core utils & constants**: `ApiError`, `ApiResponse`, `constants/` (`HTTP_STATUS`,
   `ERROR_CODES`, app constants) with a barrel `index.js`.
6. **App & server bootstrap**: `class App`, `class Server` with graceful shutdown,
   `nodemon.json`, `dev`/`start` scripts.
7. **Core middlewares**: `requestId`, pino-http, `notFound`, `errorHandler`, helmet, cors,
   compression, body limits.
8. **Database**: `prisma` + `@prisma/client` (+ driver adapter if needed),
   `prisma/schema.prisma`, `prisma.config.js`, `class Database`, `db:*` + `postinstall` scripts,
   generated client in `.gitignore`, `docker-compose.yml` with Postgres. Check the current Prisma
   docs for the plain-JS + ESM setup first.
9. **Base layer**: `BaseRepository`, `helpers/object.helper.js` (`pick`, `omit`),
   `helpers/pagination.helper.js`, `PAGINATION`/`SORT_ORDER` constants.
10. **Validation middleware**: Joi `validate()` writing to `req.validated`.
11. **Module registry + health module**: `modules/index.js` (`rootModules`/`apiModules`),
    `/health` (liveness) and `/health/ready` (DB check, 503 when down).
12. **Rate limiting**: global API limiter + `authRateLimiter` preset.
13. **Testing** _(only when asked)_: Vitest config, `tests/setup.js`, first unit test and
    integration tests.
14. **Git hooks**: husky + lint-staged.
15. **Docker**: multi-stage `Dockerfile`, `.dockerignore`, `api` service in compose under a
    `full` profile.
16. **CI**: `.github/workflows/ci.yml` (`npm ci`, lint, format:check, test, `npm audit`).
17. **README**: quick start, scripts table, API table, link to CLAUDE.md.

## After setup

- Domain modules: `user`, `auth`, then the LMS modules (CLAUDE.md §14).
- Optional infra when needed: OpenAPI docs, request timeouts, Redis cache, job queue, email,
  file storage, metrics, tracing (end of CLAUDE.md §13).
