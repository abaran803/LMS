# Server practice tasks

Hands-on tasks for exploring and changing this codebase. Work on a throwaway branch
(`git switch -c practice/server`) so `main` stays clean. One task per commit.

Setup: `docker compose up -d` (Postgres), then `npm run dev`.

Rules for every API change (from [CLAUDE.md](CLAUDE.md)): update `<module>.docs.js`, run
`npm run docs:bruno`, run `npm run lint`.

---

## Part 1: Explore (read and trace, no changes)

- [ ] **E1. Boot sequence.** Trace `src/server.js` → `src/app.js` → `src/modules/index.js`. Write
      down the order: config validation, DB connect, middleware order, route mounting, 404, error
      handler. Why must the error handler be last? What happens on Ctrl+C?
- [ ] **E2. Config.** Read `src/config/index.js`. Break `.env` on purpose (short
      `JWT_ACCESS_SECRET`, both JWT secrets the same, `PORT=abc`) and read each startup error.
      Find the one place `process.env` is read, and why `prisma.config.js` imports the app config.
- [ ] **E3. Follow one request.** Trace `POST /api/v1/loans`: rate limiter → `authenticate` →
      `validate` → controller → service → repository → Prisma → `ApiResponse`. Add a
      `logger.debug` in each layer (`LOG_LEVEL=debug`) and watch the order. Find where
      `X-Request-Id` is attached to every log line.
- [ ] **E4. Errors.** Throw `ApiError.notFound()` from a service, then a plain
      `new Error('boom')`. Compare the responses (also with `NODE_ENV=production`). In
      `src/common/middlewares/errorHandler.middleware.js`, find how Prisma errors like `P2002`
      (duplicate unique value) are mapped.
- [ ] **E5. Database.** Open `npm run db:studio` and psql
      (`docker compose exec postgres psql -U lms -d lms`). Run `\d users` and `\d loans`: find the
      partial unique indexes and CHECKs that are not in `schema.prisma`, then find them in the
      migration SQL. Run `SELECT * FROM _prisma_migrations;` and work out what each column means.
- [ ] **E6. Auth by hand.** With Bruno (`bruno/`) or curl: register (the link is in the log),
      verify, log in, refresh, then refresh again with the old token. Check `refresh_tokens` in
      psql: the whole family is revoked. Find why in `src/modules/auth/auth.service.js`.
- [ ] **E7. Library rules.** Borrow 3 books, try a 4th. Reserve a book, try to borrow it as
      another user. In psql, push a loan's `due_at` into the past, return it and check `fines`.
      Map each error to its line in `src/modules/borrow/borrow.service.js`.
- [ ] **E8. Docker.** Read the comments in `Dockerfile` and `docker-compose.yml`. Run
      `docker compose --profile full up -d --build`, then `docker compose ps`,
      `docker compose logs migrate`, `docker image ls lms-server`. Why does `migrate` use the
      `build` target? What does `service_completed_successfully` do?

---

## Part 2: Change things (easy to hard)

### Constants and config

- [ ] **C1. Change a library rule.** Max open loans 3 → 5, fine ₹20 → ₹10 per day, in
      `src/modules/borrow/borrow.constants.js`. Check that `/docs` shows the new numbers without
      editing any text, and find out why.
- [ ] **C2. `MAX_RENEWALS` 3 → 5.** The constant alone isn't enough: a DB CHECK enforces 0–3.
      Write a migration (`npm run db:migrate:create -- --name raise_max_renewals`, then edit the
      SQL) that drops and re-creates `loans_renewal_count_check`. Done when a 4th renewal succeeds.
- [ ] **C3. New env var.** Add `LOAN_PERIOD_DAYS` (default 15, range 1–60) to the joi schema,
      `.env.example` and the `api` service in `docker-compose.yml`. Use it in borrow instead of the
      constant. Check that an invalid value makes startup fail.

### Prisma schema, migrations and seed

- [ ] **P1. Add a nullable column.** `Book.language String? @db.VarChar(50)`. Migrate, then add it
      to validation, `BOOK_PUBLIC_SELECT`, the docs and a `?language=` filter on `GET /books`.
- [ ] **P2. Make it required with a backfill.** `language` required, default `'English'`. Look at
      the SQL Prisma generates; backfill nulls in the migration before `SET NOT NULL`.
- [ ] **P3. Rename a column safely.** `Book.genre` → `category`. Prisma generates drop + add (data
      loss): hand-edit to `ALTER TABLE books RENAME COLUMN genre TO category;`. Fix validation,
      filters, docs and Bruno. Check that old data is still there.
- [ ] **P4. A new enum.** `enum BookCondition { new good worn damaged }` on `Book`, default `good`.
      Mirror it in a constants file (see the `AccountType` comment) and let an admin set it via
      `PATCH /books/:id`.
- [ ] **P5. Seed books.** Extend `prisma/seed.js` to create ~10 books when the table is empty,
      through `BookModule`'s service. Idempotent: running it twice creates no duplicates.
      Check that `npm run db:reset` re-applies all migrations and seeds users plus books.
- [ ] **P6. Seed a scenario.** An overdue loan (`dueAt` in the past) and one active reservation
      for the seed user. Log in as them: borrowing is blocked and `GET /loans/fines` shows an
      estimate.
- [ ] **P7. Migration troubleshooting.**
  - [ ] (a) Add a column directly in psql, then run `npm run db:migrate` and deal with the drift.
  - [ ] (b) Apply a migration with a deliberate SQL error, then recover with
        `npx prisma migrate resolve --rolled-back <name>`.
  - [ ] (c) Run `npm run db:migrate:deploy` and explain why it never creates a migration.

### Routes, controllers, services, repositories

- [ ] **R1. `GET /books/genres`.** Distinct genres with a count each. Touches route (must come
      before `/:id`; find out why), controller, service, repository (`groupBy`), constants, docs,
      Bruno.
- [ ] **R2. `GET /loans/overdue`** (admin only, paginated). Overdue open loans with user and book.
      Reuse `adminOnly`, the pagination helper and `BaseRepository`.
- [ ] **R3. `POST /loans/fines/:id/pay`** (admin only). Sets `paidAt`. 404 for an unknown fine, 409
      if already paid. Check the user can borrow again once all fines are paid.
- [ ] **R4. Business rule.** A user may not reserve a book they returned in the last 7 days.
      Service change + new message in constants + new error case in docs.
- [ ] **R5. Computed field.** Add `daysOverdue` to each loan in `GET /loans/me`. Decide: service or
      mapper (see `src/modules/reservation/reservation.mapper.js`).
- [ ] **R6. `POST /books/:id/restore`** (admin only). Handle the partial unique index: what if a new
      active book already has the same ISBN?
- [ ] **R7. `POST /loans/:id/transfer`** (admin only). Close a loan and open one for another user in
      a single `$transaction`, enforcing the target user's limits. Throw half-way and confirm
      nothing changed.
- [ ] **R8. Rate limit a route.** Put `authRateLimiter` on `POST /auth/resend-verification` if it
      isn't there. Lower the limit through env and loop until you get a 429.

### Middleware and cross-cutting

- [ ] **M1. Request timeout middleware** (on the "later" list in CLAUDE.md §13): 503 after N ms from
      config. Test with a route that sleeps.
- [ ] **M2. `X-Response-Time` header** on every response; log requests slower than 500 ms at `warn`.
- [ ] **M3. Audit log.** `logger.info` with `userId` and `bookId` on every borrow, return and
      delete. Check tokens and passwords still come out redacted.

### Docker and compose

- [ ] **D1. Node version.** `docker build --build-arg NODE_VERSION=22 -t lms-server:node22 .` and
      compare image sizes.
- [ ] **D2. `--omit=optional`.** Remove it from the runtime stage, rebuild, compare sizes, read the
      comment explaining it, put it back.
- [ ] **D3. Healthcheck.** Stop Postgres while the API container runs: is it still `healthy`?
      Explain (liveness vs readiness). Think about why pointing HEALTHCHECK at `/health/ready` is a
      bad idea.
- [ ] **D4. Seed in compose.** One-shot `seed` service under the `full` profile, after `migrate`
      (`depends_on: service_completed_successfully`), reading `SEED_*` from `.env`.
- [ ] **D5. pgAdmin.** A `pgadmin` service under a new `tools` profile on port 5050. Connect to
      `postgres` by service name, not `localhost`, and understand why.
- [ ] **D6. Persisted data.** `down` then `up`: data survives. `down -v`: it's gone. Back up with
      `pg_dump` via `docker compose exec`, wipe the volume, restore.
- [ ] **D7. Graceful shutdown.** `docker compose stop api` and read the shutdown logs. Temporarily
      remove `tini` from `ENTRYPOINT`, rebuild and compare. What does PID 1 have to do with it?

### Tests (stretch)

- [ ] **T1.** Unit test for the fine calculation, including the partial-day edge case.
- [ ] **T2.** Integration test for R1 (`/books/genres`) with Supertest.
- [ ] **T3.** `npm run test:coverage`, open `coverage/index.html`, pick the least-covered service,
      add one test.

---

Suggested order: E1–E8 → C1–C3 → P1 → P5 → R1 → D1–D3 → the rest. P1 → R1 is the best pair: it
takes one change through every layer (schema → migration → validation → repo → service →
controller → route → docs → Bruno).
