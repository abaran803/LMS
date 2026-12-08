# Remaining work

Everything still to set up and build for the LMS client. The standards are in
[CLAUDE.md](CLAUDE.md). The developer asked Claude to set the setup steps and their order. Every
library or tool choice inside a step is still the developer's: where a step says **(ask)**,
Claude asks with options before doing it.

**Setup steps** are numbered, one commit each, on the `chore/client-setup` branch.
**Feature modules** are lettered (A, B, …). Each gets its own branch (`feat/client-<module>`),
and each numbered part inside it is one commit.

**When a step or part is finished, delete it from this file in the same commit**, and delete a
module once all its parts are gone. Don't renumber or re-letter what's left; new steps take the
next free number, new modules the next free letter.

Already decided: JavaScript only, no TypeScript; React, as a single-page app (SPA); Vite, npm,
Node 24; Tailwind CSS and shadcn/ui for the design system; type-based folders inside `src/`, not
modular (`components/`, `helpers/`, `tests/`, `services/`, `store/`, `core/` for common
components, `utils/`, …); Redux + Redux Toolkit for app-wide state; React Hook Form for forms;
TanStack Query (React Query) for API calls; axios for HTTP; Vitest for tests (written only when
asked). Folders in `src/`: `assets/`, `components/`, `config/`, `constants/`, `core/` (shadcn/ui
primitives in `core/ui/`), `helpers/`, `hooks/`, `layouts/`, `pages/`, `routes/`, `services/`,
`store/`, `styles/`, `tests/`, `utils/` (shadcn's `cn()` here); React Router; zod; lucide-react;
Sonner. Feature modules follow the
server's modules and parts, with `auth` first.

## Setup steps

Steps 1 (React SPA) and 2 (Vite project init) are done.

### 3. Formatting

Prettier config and ignore file, `.editorconfig`, `format` / `format:check` scripts. Config
values and whether to share them with `server/` **(ask)**.

### 4. Linting

ESLint flat config, `lint` / `lint:fix` scripts, `eslint-config-prettier`. Base rules and React
plugins **(ask)**.

### 5. Editor (VS Code)

Shared settings and recommended extensions so every developer gets format and lint on save.
Root `.vscode/` or `client/.vscode/` **(ask)**.

### 6. Git hooks

husky + lint-staged for client files. Where husky lives, given that `server/` already installs it
from `server/.husky` **(ask)**.

### 7. Import aliases

`jsconfig.json` and the matching Vite alias, so imports and editor auto-imports agree. Alias style
(`@/`, `#`, …) **(ask)**.

### 8. Folder skeleton

Create the agreed `src/` folders and move the entry files into place.

### 9. Environment config

`.env.example`, `config/` reading the API base URL and other settings, validated at startup.
Validation approach **(ask)**. How the dev app reaches the API: dev-server proxy or server CORS
**(ask)**.

### 10. Tailwind CSS

Install and wire Tailwind with Vite, global stylesheet in `styles/`. Tailwind version and plugin
**(ask)**.

### 11. shadcn/ui and theming

`components.json` pointing primitives to `core/ui/` and `cn()` to `utils/`, light and dark
design tokens, fonts, dark-mode switching. Tokens, fonts and dark-mode behaviour **(ask)**.

### 12. Icons and toasts

lucide-react icons and Sonner toasts (shadcn's `sonner` component).

### 13. Routing

Router, `routes/` with signed-in, verified-email and admin-only guards, `layouts/` (app shell
with the sidebar), placeholder `pages/` and a 404 page, with React Router. Router mode (declarative or data) **(ask)**.

### 14. Redux store

`store/` with Redux Toolkit, the `Provider`, first slices (signed-in user, theme). Which state
goes in Redux vs. React Query **(ask)**.

### 15. HTTP client

axios instance in `services/`: base URL, reading the server's `ApiResponse` / `ApiError`
envelope, error mapping. Auth token storage and the refresh-on-401 flow **(ask)**; a server
change (e.g. httpOnly cookie) would be its own server branch first.

### 16. React Query

`QueryClient` and provider, defaults (stale time, retries, refetch on focus), query-key
conventions in `constants/` **(ask defaults)**.

### 17. Forms and validation

React Hook Form setup with shadcn's form components, schema validation mirroring the server's
rules, mapping server field errors onto fields, with zod.

### 18. Error and loading states

Error boundary, loading and empty-state components in `core/`, date formatting. Date library or
`Intl` **(ask)**.

### 19. Testing _(only when the developer asks)_

Vitest config, test setup in `tests/`, `test` scripts. DOM/testing libraries and API mocking
**(ask)**.

### 20. Docker

Production image serving the built app, compose integration. Whether to do it, and the web
server **(ask)**.

### 21. CI

Client job in `.github/workflows/` (lint, format check, build, tests when they exist, audit).
Same workflow file or a new one **(ask)**.

### 22. README

`client/README.md`: quick start, scripts, folder structure, link to `CLAUDE.md`.

## Feature modules

The same modules and parts as the server (see `server/SETUP_REMAINING.md`), in the server's
order except that `auth` comes first. Each builds the screens for its server module.

### A. `auth`

1. Register.
2. Login (and token refresh).
3. Logout.
4. Change password.
5. Email verification.
6. Password reset.

### B. `user`

1. Get and update my profile.
2. Admin: list users.
3. Admin: create a user.
4. Admin: get a user.
5. Admin: update a user.
6. Admin: delete a user.

### C. `book`

1. Add a book (admin only).
2. List books.
3. Get a book by id.
4. Update a book (admin only).
5. Delete a book (admin only).

### D. `borrow`: borrowing and returning _(waits for the server module)_

1. Borrow a book.
2. Return a borrowed book.
3. Renew a borrowed book.

### E. `reservation`: reservation management _(waits for the server module)_

1. Reserve a book.
2. Cancel a reservation.

### F. History and fines _(waits for the server module)_

1. Get the borrowing history.
2. Get fines.
3. Pay fines. Needs module G, so it waits until payment exists; until then fines can only be
   viewed.

### G. `payment`

Coming soon. Details to be decided.
