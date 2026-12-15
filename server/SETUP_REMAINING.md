# Remaining work

Everything still to build for the LMS server, in the order to do it. The standards are in
[CLAUDE.md](CLAUDE.md) (§14 for domain modules, end of §13 for optional infra).

**Domain modules** are lettered (A, B, …). Each module gets its own branch
(`feat/<module>-module`), and each numbered part inside it is one commit. Part numbers start at 1
in every module.

**When a part is finished, delete it from this file in the same commit**, and delete the module
once all its parts are gone. Don't re-letter or renumber what's left. A new module takes the next
free letter; a new part takes the next free number in its module. Optional infra steps keep
their own numbers (a new one gets 24, 25, …).

Setup (CLAUDE.md §13) is complete. The `user` module and the `auth` module (register, login,
refresh with rotation, logout, change password, email verification with a 3-day grace period,
password reset) are done, together with the email service (`MailService`, Resend or log).
Module A (`book`: add, list, get, update and delete books) is done. Module B (`borrow`: borrow
a book, return it with late fines and renew it, list my open loans (`GET /loans/me`), with the
`loans` and `fines` tables) is done. Module C (`reservation`: reserve a book, `POST /reservations`,
cancel it, `POST /reservations/:id/cancel`, and list my active reservations,
`GET /reservations/me`, with the `reservations` table, owned by the
borrow module) is done. Module D part 1 (borrowing history, `GET /loans/history`: a user's
loans, open and returned, each with its fine, paginated; an admin may pass `?userId=`) is done. Part 2 (fines, `GET /loans/fines`: a user's fines with
their loans, paginated, `?status=paid|unpaid`, plus `meta.summary` with the unpaid total and an
estimate for overdue loans not returned yet; an admin may pass `?userId=`) is done.
Reservations count toward the
3-book limit, need no overdue books or unpaid fines, and only available books can be reserved.
Borrowing a reserved book collects the reservation. Expiry is lazy: a stale reservation is
expired when someone next reserves or borrows that book.

## Domain modules (CLAUDE.md §14)

LMS here means a library management system. Each module follows §5, with ownership and role
checks in the service. The developer provides the schemas before each module is built.

Admin user management (list users, update user details, delete a user, all admin only) is
already done in the `user` module (`GET /users`, `PATCH /users/:id`, `DELETE /users/:id`).

### Library rules

- Each book is a single copy. A book only tracks whether it is available.
- A user can hold at most **3 books** at a time, and they must be 3 different books.
- A loan lasts **15 days**. It can be renewed **up to 3 times**, 15 more days each time.
- A book kept past its due date costs a fine of **Rs 20 per day**.
- A user with unpaid fines can't borrow a new book until they've paid all of them.
- A borrowed book (renewed or not) can't be borrowed by anyone else until it's returned.
- Reserving a book sets it aside for that user only, so nobody else can borrow it. A reservation
  expires if the user doesn't collect the book within **30 days**.

### D. History and fines

3. Pay fines. Needs module E, so it waits until payment exists; until then fines can only be
   viewed.

### E. `payment`

Coming soon. Details to be decided.

## Optional infra (end of CLAUDE.md §13, add when a step needs it)

- **17. Request timeout middleware.**
- **18. Redis cache** as `common/services/cache.service.js`. Also the shared store for the rate
  limiters before running more than one instance.
- **19. Background jobs / queue.** First jobs: purge expired (and long-revoked) rows from
  `refresh_tokens`, and used or expired rows from `account_tokens`, which nothing deletes yet.
  Then move the auth emails (`AuthService#emailAccountTokenInBackground`, now an un-awaited
  promise in the request process) onto the queue, so they survive a restart and get retries.
- **21. File storage service** (`StorageService`), e.g. for book cover images.
- **22. Metrics** (`/metrics`, Prometheus).
- **23. Tracing** (OpenTelemetry).
