# Remaining work

Everything still to build for the LMS server, in the order to do it. Each step is one commit.
The standards for each step are in [CLAUDE.md](CLAUDE.md) (§14 for domain modules, end of §13
for optional infra).

**When a step is finished, delete it from this file in the same commit.** Don't renumber the
others. A new step gets the next free number (24, 25, …) and goes in the section where it
belongs.

Setup (CLAUDE.md §13) is complete. The `user` module and the `auth` module (register, login,
refresh) are done.

## Domain modules (CLAUDE.md §14)

### Auth

- **2. Change password**: `PATCH /auth/password` (or `/users/me/password`) for a signed-in
  user. Requires the current password; uses `passwordField` for the new one.
- **3. Refresh token hardening + logout**: `refresh_tokens` table storing hashed tokens, rotation
  on every refresh (reuse of an old token revokes the family), `POST /auth/logout`.
- **4. Email verification and password reset** (needs step 20, the email service, first):
  verification and reset tokens, `POST /auth/forgot-password`, `POST /auth/reset-password`,
  `POST /auth/verify-email`.

### Access model

- **5. Decide how instructors are represented** before course authoring (§14.3): add
  `instructor` to `AccountType`, or a separate role/permission model. A decision for the
  developer, then a migration plus updates to `ACCOUNT_TYPES` and CLAUDE.md.

### LMS (§14.3, each follows §5; ownership and role checks in the service)

- **6. `category`**: course categories (admin-managed).
- **7. `course`**: courses with an owner/instructor, publish status, category.
- **8. `courseSection` / `lesson`**: course content, nested under `/courses/:courseId`.
- **9. `enrollment`**: a user joins a course.
- **10. `progress`**: lesson completion per enrolled user.
- **11. `assessment` / `quiz`**: quizzes attached to courses or lessons.
- **12. `submission`**: quiz/assignment attempts and grading.
- **13. `certificate`**: issued on course completion.
- **14. `review`**: course ratings and reviews by enrolled users.
- **15. `payment`** _(only if paid courses are needed)_.

## Optional infra (end of CLAUDE.md §13, add when a step needs it)

- **16. OpenAPI / Swagger docs.**
- **17. Request timeout middleware.**
- **18. Redis cache** as `common/services/cache.service.js`. Also the shared store for the rate
  limiters before running more than one instance.
- **19. Background jobs / queue.**
- **20. Email service** (`MailService`). Needed by step 4.
- **21. File storage service** (`StorageService`), e.g. for course media and certificates.
- **22. Metrics** (`/metrics`, Prometheus).
- **23. Tracing** (OpenTelemetry).
