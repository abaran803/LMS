# CLAUDE.md — LMS Client

The frontend for the LMS (library management system) API in [`../server`](../server). The
screens are designed in the prototype canvas first:
<https://claude.ai/artifact/H9c1ENNrKv2GeFdopH9ZwN>.

## 0. How to work in this folder (read first)

- **The developer makes every decision.** Never pick a library, tool, pattern, folder layout,
  naming rule or config value on your own, not even a "sensible default". For each decision,
  show the options with their trade-offs and your recommendation, then wait for the developer's
  choice. Only what is listed under §2 and §3 has been decided.
- **Only build what is asked.** Do not scaffold steps from [`SETUP_REMAINING.md`](SETUP_REMAINING.md)
  that weren't requested in the current task.
- **One setup step per commit.** When a step is done, delete it from `SETUP_REMAINING.md` and
  record what now exists in §1, in the same commit.
- **Decisions are recorded in the commit message only.** There is no decision log. This file
  states the resulting standards (what to use and how), not the reasons.
- Install dependencies only as part of the step that needs them, and pin them with the lockfile.
- **Do not write tests unless explicitly asked.**
- **Never commit or push.** Claude only makes the changes, then suggests a Conventional Commit
  message in the reply. The developer reviews, commits and pushes.

### 0.1 Keep this file in sync

Whenever a change adds, replaces or removes a library, pattern, folder, script, env var or
convention, update this file in the same task: §1 for what exists now, §3 for the stack.
If the developer's own code sets a pattern that differs from what's written here, adopt it as
the standard and say so in the reply.

## 1. Current state

- **Project**: Vite + React SPA, set up by hand (no `create-vite` template). Entry is
  `index.html` → `src/main.jsx` (renders `<App />` inside `StrictMode` and the Redux `Provider`
  into `#root`) → `src/App.jsx` (calls `useThemeSync()`, mounts the `QueryClientProvider`,
  `TooltipProvider`, the `RouterProvider`, the `Toaster` and the React Query Devtools).
- **Folders**: `src/` holds every agreed folder (see §2), with `core/ui/` inside `core/`. Empty
  folders keep a `.gitkeep` so git tracks them; delete it once the folder has a real file. Only
  the entry files `main.jsx` and `App.jsx` sit at the `src/` root.
- **Config**: `vite.config.js` with `@vitejs/plugin-react`, `@tailwindcss/vite`, the import
  aliases, the dev API proxy (off under Vitest) and the Vitest `test` block. The dev server uses
  Vite's default port, 5173.
- **Environment**: `.env.example` lists every variable; copy it to `.env` (git-ignored). Only
  `VITE_*` variables reach the browser bundle, so never put a secret in one.
  `VITE_API_BASE_URL` is the API base including the server's `API_PREFIX`, with no trailing `/`:
  a same-origin path (`/api/v1`) or a full http(s) URL. `API_PROXY_TARGET` (dev only, read by
  `vite.config.js`) is the server's address (`http://localhost:3000`). `VITE_DEV_ADMIN_EMAIL`,
  `VITE_DEV_ADMIN_PASSWORD`, `VITE_DEV_USER_EMAIL` and `VITE_DEV_USER_PASSWORD` (optional, dev
  only) are the seeded accounts for the dev sign-in tab; they go in `.env.development.local`,
  which only the dev server loads, and `vite.config.js` fails `vite build` when any `VITE_DEV_*`
  is set for it, so they never reach a bundle.
- **App config**: `src/config/env.schema.js` is a zod schema of every `VITE_*` variable;
  `src/config/index.js` parses `import.meta.env` with it, throws one error listing every problem,
  and exports a frozen `config` object (`mode`, `isDev`, `isProd`, `api.baseUrl`,
  `devAccounts`: `[{ accountType, email, password }]` for each dev pair with both values set,
  always empty outside dev). `main.jsx`
  imports it first so a bad env fails before anything renders. Read settings from `@config/index.js`,
  never from `import.meta.env` directly. A new variable goes in the schema, `config` and
  `.env.example` together.
- **Reaching the API in dev**: when `VITE_API_BASE_URL` is a path, the Vite dev server proxies
  that path to `API_PROXY_TARGET`, so the browser makes same-origin calls and the server needs no
  CORS in dev (`CORS_ORIGINS` can stay empty). In production the API must be served on the same
  origin by a reverse proxy, or `VITE_API_BASE_URL` set to the API's full URL with this app's
  origin in the server's `CORS_ORIGINS`.
- **Import aliases**: one per `src/` folder, `@<folder>/*` → `src/<folder>/*` (`@assets`,
  `@components`, `@config`, `@constants`, `@core`, `@helpers`, `@hooks`, `@layouts`, `@pages`,
  `@routes`, `@schemas`, `@services`, `@store`, `@styles`, `@tests`, `@utils`), plus `@/*` → `src/*` for files
  at the `src/` root (e.g. `import App from '@/App.jsx'`). They are set in two places that must
  match: `SRC_FOLDERS` in `vite.config.js` (for the build) and `paths` in `jsconfig.json` (for the
  editor). A new top-level `src/` folder gets its alias in both. Import across folders with an
  alias, and always write the file extension (`.js` / `.jsx`). `jsconfig.json` uses
  `"jsx": "preserve"` so editor auto-imports of `.jsx` files keep their `.jsx` ending.
- **Node**: `.nvmrc` pins 24, the same as `server/`. `engines` is Vite's own requirement.
- **Scripts**: `dev` (dev server), `build` (production build into `dist/`), `preview` (serve
  `dist/` locally), `format` (Prettier writes every file), `format:check` (Prettier checks only),
  `lint` (ESLint checks), `lint:fix` (ESLint fixes what it can), `test` (Vitest runs once),
  `test:watch` (Vitest in watch mode), `test:coverage` (one run with V8 coverage into
  `coverage/`).
- **Formatting**: Prettier with `.prettierrc.json` (semicolons, single quotes, trailing commas
  everywhere, print width 100, 2-space indent, LF), `.prettierignore` (`node_modules/`, `dist/`,
  `coverage/`, `package-lock.json`), and `.editorconfig` (UTF-8, LF, 2 spaces, final newline,
  trim trailing whitespace except in Markdown, max line 100). These are the client's own copies
  of `server/`'s files, with the same values; keep the two in step by hand. The client adds
  `prettier-plugin-tailwindcss`, which sorts Tailwind classes in `className` and inside `cn()` /
  `cva()` calls (`tailwindFunctions`), reading the theme from `tailwindStylesheet`
  (`./src/styles/index.css`).
- **Styling**: Tailwind CSS v4 through its Vite plugin (`@tailwindcss/vite`), CSS-first: no
  `tailwind.config.js` and no PostCSS config. The global stylesheet is `src/styles/index.css`,
  imported once in `main.jsx`; theme customisation goes there. Style with utility classes in
  `className`, using the design tokens below, never raw colours.
- **Design system**: shadcn/ui, style `radix-vega` (Radix UI primitives) in `components.json`,
  set up by hand (`shadcn init` was not run, as it writes its own paths and theme). Add
  components with `npx shadcn@latest add <name>`: they land in `src/core/ui/` (`ui` alias
  `@core/ui`), other aliases are `@components`, `@utils`, `@hooks`. Every component needs
  `radix-ui` and `class-variance-authority` (installed) and imports `cn` from the `cn` package
  directly. Our own code imports `cn` from `@utils/cn.js`, which re-exports that package.
  After each `shadcn add`, tidy the generated files by hand: add the file extension to their
  `@core/ui/…` and `@hooks/…` imports, delete an unused `import * as React`, turn its
  `function` declarations into arrow functions, and move any hook shadcn writes into a literal
  `client/@hooks/` folder into `src/hooks/`. In use:
  `alert-dialog`, `badge`, `breadcrumb`, `button`, `dialog`, `dropdown-menu`, `empty`, `field`, `input`, `label`,
  `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `sonner`, `spinner`, `switch`, `table`,
  `textarea`, `toggle`, `toggle-group`, `tooltip`. (`form` is an empty placeholder in the `radix-vega` registry;
  `field` replaces it.)
  `src/hooks/use-mobile.js` (the sidebar's) was rewritten with `useSyncExternalStore`, so
  re-adding it overwrites that. Tooltips need the `TooltipProvider` mounted in `App.jsx`.
  `index.css` imports `tw-animate-css` (animations) and `shadcn/tailwind.css` (the `shadcn` dev
  dependency: `data-*` state variants and keyframes the components use).
- **Design tokens**: in `index.css`, from the prototype. `:root` (light) and `.dark` set CSS
  variables with shadcn's names (`--background`, `--foreground`, `--card`, `--popover`,
  `--primary` (teal), `--secondary`, `--muted`, `--accent` (hover background),
  `--destructive`, `--border`, `--input`, `--ring`, `--sidebar-*`) plus our own
  `--primary-soft`, `--destructive-soft`, `--warning`, `--warning-soft`, `--info` and
  `--info-soft` for badges, alerts and active nav items. `@theme inline` turns each into a
  colour utility (`bg-primary`, `text-muted-foreground`, `bg-warning-soft`…). `--radius` is
  `0.625rem`, so `rounded-md` = 8px (inputs, buttons), `rounded-lg` = 10px, `rounded-xl` = 14px
  (cards). A new token goes in `:root`, `.dark` and `@theme inline` together. No chart
  tokens yet.
- **Fonts**: self-hosted with `@fontsource-variable/inter` (body, `font-sans`, the default)
  and `@fontsource-variable/space-grotesk` (headings, `font-heading`), imported in `index.css`
  and bundled by Vite. The base layer sets `body` to `text-sm` (14px, as in the prototype) and
  `h1`–`h6` to `font-heading` with `-0.01em` tracking.
- **Dark mode**: class-based. `<html class="dark">` switches the tokens, and `dark:` utilities
  apply inside it. Three choices, `light`, `dark` and `system` (the default, following the
  OS), saved in `localStorage` under `theme` (`THEMES`, `DEFAULT_THEME`, `THEME_STORAGE_KEY` in
  `src/constants/theme.js`). An inline script in `index.html` sets the class before the first
  paint, so there is no flash. Change its key and values together with the constants.
  `src/utils/theme.js` has `getStoredTheme`, `storeTheme`, `resolveTheme`, `applyTheme` and
  `onSystemThemeChange`. The choice lives in the Redux `theme` slice (see State); `useThemeSync()`
  (`src/hooks/useThemeSync.js`, called once in `App.jsx`) saves it, applies the class and, while
  it is `system`, follows OS changes. `ThemeToggle` (`src/components/ThemeToggle.jsx`), on the
  right of the `AppLayout` header, is a sun/moon icon button opening a dropdown with Light, Dark
  and System.
- **Icons**: `lucide-react`. Import each icon by name with the `Icon` suffix
  (`import { InfoIcon } from 'lucide-react'`), size it with `size-*` and colour it with token
  utilities (`text-muted-foreground`).
- **Toasts**: Sonner through shadcn's `sonner` component, `src/core/ui/sonner.jsx`, changed by
  hand: it does not use `next-themes` (not installed); `theme` is a prop, default `system`, which
  `App.jsx` feeds from the Redux theme. Toasts are neutral (popover background and border from our
  tokens, no `richColors`) with a lucide icon per type coloured by token: success `text-primary`,
  info `text-info`, warning `text-warning`, error `text-destructive`. One
  `<Toaster position="top-right" theme={theme} />` is mounted in `App.jsx`; show toasts with
  `toast()`, `toast.success()`, `toast.error()`… imported from `sonner`. Re-running
  `shadcn add sonner` overwrites these changes.
- **Routing**: React Router in data mode. `src/routes/index.jsx` builds the `router` with
  `createBrowserRouter`; `App.jsx` renders it with `RouterProvider`. Every path is in `ROUTES`
  (`src/constants/routes.js`); never write a path string elsewhere, and build paths with params
  with `generatePath(ROUTES.BOOK, { bookId })`. Pages live in `src/pages/` as `<Name>Page.jsx`,
  default-exporting the component, and are lazy-loaded per route through the `lazyPage`
  helper in `routes/index.jsx`, so each is its own chunk (the 404 page is imported eagerly).
  The root route renders `RootLayout` (`src/layouts/RootLayout.jsx`: `NavProgress`, then the
  matched layout). Route tree: public auth pages in `AuthLayout` (`/login`, `/register` and
  `/forgot-password` inside `RequireGuest`; `/verify-email` and `/reset-password` open to
  everyone); then `RequireAuth` → `RequireVerifiedEmail` → `AppLayout` holding `/` (redirects
  to `/books`), `/books`, `/books/:bookId`, `/loans`, `/history`, `/profile`, and `RequireAdmin`
  around `/admin/books`, `/admin/users`, `/admin/users/:userId`; `*` is the 404 page. Every page
  but the 404, the auth pages (`/login`, `/register`, `/verify-email`, `/forgot-password`,
  `/reset-password`), `/books`, `/books/:bookId`, `/loans`, `/history`, `/profile`, `/admin/books`, `/admin/users` and
  `/admin/users/:userId` is a placeholder for its feature module.
- **Route errors**: React Router's `errorElement`, rendering `RouteError`
  (`src/core/RouteError.jsx`), at two levels: a pathless route just inside `AuthLayout` and
  just inside `AppLayout` wraps every page, so a page that throws while rendering, or whose lazy
  chunk fails to download, shows the error inside the layout (the sidebar stays); the root route
  has `<RouteError fullScreen />` for anything above that (a layout or a guard). It offers
  "Reload page" and "Go home" (both full page loads), and in dev shows the error's stack. A new
  page route goes inside the existing pathless route so it keeps the boundary.
- **Loading states**: `PageLoader` (`src/core/PageLoader.jsx`) is a centred `Spinner` that
  fills its parent; the root route's `hydrateFallbackElement` is
  `<PageLoader className="min-h-svh" />`, shown while the first page's chunk loads. Later
  navigations keep the current page and show `NavProgress` (`src/core/NavProgress.jsx`): a thin
  `bg-primary` bar sliding across the top while `useNavigation().state` is not `idle`
  (`animate-nav-progress`, defined in `index.css`). Pages show their own data loading with
  `Skeleton` shaped like the content, or `PageLoader` where no shape fits.
- **Empty and error states**: shadcn's `empty` parts (`Empty`, `EmptyHeader`, `EmptyMedia`
  with `variant="icon"`, `EmptyTitle`, `EmptyDescription`, `EmptyContent` in
  `src/core/ui/empty.jsx`) for "nothing here yet" screens, composed in place with a lucide icon
  and an optional action. `ErrorState` (`src/core/ErrorState.jsx`) builds on them for content
  that failed to load: `if (isError) return <ErrorState error={error} onRetry={refetch} />`.
  It shows an `ApiError`'s message (any other error gets a generic one), a destructive-tinted
  icon, and a "Try again" button calling `onRetry`; `title` and `action` override the defaults.
- **Dates**: `Intl`, no date library. `src/utils/date.js` has `formatDate` (`10 Dec 2026`),
  `formatDateTime` (`10 Dec 2026, 2:05 pm`), `formatRelative` (`in 3 days`, `yesterday`,
  `now`) and `toDate`, in the browser's locale and time zone, with the `Intl` formatters
  created once. Each takes an ISO string (as the API sends), a `Date` or a timestamp; a missing
  or invalid value formats as `''`. Never format dates by hand or with `toLocaleString` in
  components.
- **Route guards**: `src/routes/guards/`, pathless wrapper routes that render `<Outlet />` or
  `<Navigate replace>`: `RequireGuest` (signed in → `/`), `RequireAuth` (signed out → `/login`,
  with `state.from`),
  `RequireVerifiedEmail` (no `emailVerifiedAt` → `/verify-email`) and `RequireAdmin`
  (`accountType` not `admin` → `/`). The server still enforces access; guards only steer the UI.
  They read the user from `useCurrentUser()` (`src/hooks/useCurrentUser.js`), which selects
  `state.session.user` from Redux (`null` means signed out). `ACCOUNT_TYPES` in
  `src/constants/accountType.js` mirrors the server's constant.
- **State**: Redux Toolkit. Redux holds only client state: the session (the signed-in user)
  and the theme. Everything fetched from the API (books, loans, admin lists, profile reads) goes
  in React Query, never in Redux; the user is copied into the session from the login and
  `GET /users/me` responses. `src/store/index.js` exports `createStore(preloadedState)`
  (`configureStore` over `combineSlices`, each slice mounted under its `name`; Redux DevTools in
  dev only) and the app's one `store = createStore()`; tests build their own with `createStore`.
  Slices live in `src/store/slices/<name>Slice.js`, made with `createSlice`, default-export the
  slice, and export their action creators and selectors (defined in the slice's `selectors`, so
  they take the root state). Actions are named as past-tense events. Slices stay free of side
  effects. `sessionSlice`: `user`, actions `signedIn(user)`, `userUpdated(fields)`,
  `signedOut()`, selector `selectCurrentUser`; it starts signed out (`user: null`).
  `themeSlice`: `theme` (initial value from
  `getStoredTheme()`), action `themeChanged(theme)`, selector `selectTheme`. Components use
  `useSelector` / `useDispatch` from `react-redux`.
- **HTTP client**: axios. Every API call goes through `httpClient` (default export of
  `src/services/httpClient.js`), an axios instance with `baseURL` `config.api.baseUrl`; paths
  are relative to it and live in `API_PATHS` (`src/constants/apiPaths.js`), never as strings
  elsewhere. A success resolves with the envelope body without `success`:
  `{ data, message, meta }` (`data` is `null` on 204). A failure rejects with an `ApiError`
  (`src/services/ApiError.js`): `status` (`0` when no response arrived), `code`, `message`
  (safe to show), `details` (e.g. validation `[{ location, field, message }]`), `requestId`.
  `ApiError.from(error)` converts anything a request throws. Branch on `code`, never on the
  message: `ERROR_CODES` (`src/constants/errorCodes.js`) mirrors the server's, plus
  `CLIENT_ERROR_CODES` (`NETWORK_ERROR`, `TIMEOUT`, `CANCELLED`, `UNKNOWN_ERROR`).
- **Server state**: TanStack Query (React Query). The one `queryClient` is exported from
  `src/services/queryClient.js` (so non-React code, e.g. sign-out, can reach the cache) and
  mounted with `QueryClientProvider` in `App.jsx`. Query functions call `httpClient`, so their
  errors are `ApiError`s. Defaults: `staleTime` 1 minute; refetch on window focus (and on
  reconnect) on; `gcTime` the library default (5 minutes); a query retries at most twice, and
  only when no response arrived (network, timeout; never `CANCELLED`), on a 5xx or on
  `RATE_LIMITED`; a 4xx is final at once; mutations never retry. Global errors: the
  `QueryCache`'s `onError` shows `toast.error(error.message)` only when a query that already has
  data fails (a background refetch); a first-load error is shown by the page, and each mutation
  handles its own errors. Mutations invalidate the queries they change.
- **Query keys**: hierarchical keys from the `QUERY_KEYS` factory (`src/constants/queryKeys.js`),
  never written by hand. One factory per resource, with only the keys a screen uses:
  `all` (`['<resource>']`), `lists()`, `list(params)`, `details()`, `detail(id)`, plus extras
  such as `users.me()`. Invalidate a parent key to refetch everything under it
  (`QUERY_KEYS.users.all`). Defined so far: `users`, `books` (`all`, `lists()`, `list(params)`,
  `details()`, `detail(id)`), `loans` (`all`, `mine()`: the signed-in user's open loans, `histories()` / `history(params)`: pages of their borrowing history, `fineLists()` / `fines(params)`: pages of their fines; all under `loans.all`, so a borrow, return or renew refreshes them), `reservations` (`all`, `mine()`:
  the signed-in user's active reservations).
- **React Query Devtools**: `@tanstack/react-query-devtools` (dev dependency), rendered in
  `App.jsx`; it renders nothing in a production build. Its button sits bottom-right.
- **Forms**: React Hook Form with zod through `zodResolver` (`@hookform/resolvers/zod`). Every
  form calls `useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues })`:
  a field validates when first left, then on every change. Give every field a default value
  (`''` for text). Lay forms out with shadcn's `field` parts (`FieldGroup`, `Field`,
  `FieldLabel`, `FieldDescription`, `FieldError` in `src/core/ui/field.jsx`) and wire each input
  with RHF's `<Controller>`: `<Field data-invalid={fieldState.invalid}>`, the input gets `id`,
  `{...field}` and `aria-invalid={fieldState.invalid}`, and `<FieldError errors={[fieldState.error]} />`.
  `handleSubmit` receives the schema's output (trimmed, empty optional fields as `null`).
- **Validation schemas**: zod, in `src/schemas/`, one file per server module
  (`<module>Schemas.js`, mirroring the server's `<module>.validation.js`). User-facing messages
  are written here, not copied from the server. `userSchemas.js` holds the shared field schemas:
  `emailField` (trimmed, lowercased), `passwordField` (min 8, lowercase + uppercase + digit, at most
  72 UTF-8 bytes), `nameField`, `profileFields` (optional `country`, `state`, `city`, `address`,
  `postalCode` (uppercased), `countryCode`, `phoneNumber`: an empty input becomes `null`) and
  `withPhonePair(schema)` (country code and phone number set together). The limits and patterns
  are in `src/constants/user.js`, mirroring the server's `user.constants.js`: change both
  together. A form's request schema is built from these in its feature module. Empty-field
  checks use `abort: true` so a blank field shows one error. `authSchemas.js` has
  `registerSchema` (name, email, password, `confirmPassword`). A check across fields (e.g.
  passwords match) is an object `.refine` with `path` on the field to blame and a `when` that
  runs it as soon as the fields it compares are valid (zod otherwise skips it while any field is
  invalid; it still skips it while a field is empty). `changePasswordSchema` (`currentPassword`,
  `newPassword`, `confirmPassword`): the current password is only required and bounded, like the
  login one; the new one follows `passwordField`, must differ from the current one and match
  `confirmPassword`. `profileSchema` (in `userSchemas.js`, `withPhonePair` over `name` and
  `profileFields`) is the profile form. `createUserSchema` (name, email, password,
  `accountType`, `isActive`) is the admin "Add user" form. `updateUserSchema` (`withPhonePair`
  over name, email, `accountType`, `isActive` and `profileFields`) is the admin "Edit user"
  form. `bookSchemas.js` (limits and ISBN patterns in `src/constants/book.js`, mirroring the
  server's `book.constants.js`: change both together) has `bookFields`: `title` and `author`
  (required), `isbn` (hyphens and spaces stripped, uppercased, 10 or 13 digits, an ISBN-10 may end
  in `X`), `publishedYear` (typed as text, sent as a number, from 1000 to the current year),
  `publisher`, `genre`, `description` (optional; an empty input becomes `null`), and
  `createBookSchema` and `updateBookSchema` built from them for the admin "Add a book" and
  "Edit book" forms. `bookListParamsSchema`
  parses the catalogue's URL query (`genre` one of `BOOK_GENRES`, `isAvailable` from `true` /
  `false`) and `adminBookListParamsSchema` (the same without `genre` and `isAvailable`) the admin
  book list's. `userIdSchema` and `bookIdSchema` (UUIDs) check a `:userId` / `:bookId` URL
  param before it is sent. `borrowSchemas.js` has `loanHistoryParamsSchema` (page, limit and
  `status`, one of `LOAN_HISTORY_STATUSES`) for `/history`'s URL query. `userListParamsSchema` parses the admin user list's URL
  query (see Lists): every field has a `.catch` default, so a bad value in the address bar falls
  back instead of failing.
- **Server errors on forms**: in a mutation's `onError`, call `applyServerErrors(form, error)`
  (`src/helpers/form.js`). A 422 `VALIDATION_ERROR`'s `details` go on the matching fields (the
  first is focused); everything else (`INVALID_CREDENTIALS`, `CONFLICT`, a detail for a field the
  form lacks, network errors) goes on `errors.root.server` (`ROOT_SERVER_ERROR`), which the form
  shows above its submit button (a `role="alert"` line, `bg-destructive-soft text-destructive`).
  It returns the `ApiError` for branching on `code`.
- **Partial updates**: an edit form sends only the fields that changed, through
  `pickDirtyValues(values, formState.dirtyFields, together)` (`src/helpers/form.js`); each group in
  `together` is sent whole when any of its fields changed (`PHONE_PAIR` in
  `src/constants/user.js`, as the server takes the phone fields together). Save stays disabled
  until the form is dirty.
- **API calls**: two layers. `src/services/<module>Service.js` (e.g. `authService.js`) has one
  plain async function per endpoint, calling `httpClient` with an `API_PATHS` entry and
  resolving with the response's `data` (rejecting with an `ApiError`); no React in it. React code
  reaches it through one hook per action in `src/hooks/` (`useRegister.js`, `useLogin.js`, `useLogout.js`,
  `useChangePassword.js`, `useVerifyEmail.js`, `useResendVerification.js`,
  `useRefreshSession.js`, `useForgotPassword.js`, `useResetPassword.js`, `useUpdateProfile.js`,
  `useUsers.js`, `useUser.js`, `useCreateUser.js`, `useUpdateUser.js`, `useDeleteUser.js`,
  `useBooks.js`, `useBook.js`, `useCreateBook.js`, `useUpdateBook.js`, `useDeleteBook.js`,
  `useBorrowBook.js`, `useMyLoans.js`, `useReturnLoan.js`, `useRenewLoan.js`,
  `useLoanHistory.js`, `useFines.js`, `useReserveBook.js`, `useMyReservations.js`,
  `useCancelReservation.js`): a `useMutation` (or
  `useQuery`) around the service function whose `onSuccess` does the app-wide effects (tokens,
  session, cache invalidation). The page passes its own `onSuccess` / `onError` to `mutate` for
  what is local to it (navigation, toasts, `applyServerErrors`). Forms send only the fields the
  endpoint takes (e.g. not `confirmPassword`). Services so far: `authService.js` (`register`,
  `login`, `logout`, `changePassword`, `verifyEmail`, `resendVerification`, `forgotPassword`,
  `resetPassword`), `userService.js` (`getMe`, `updateMe`, `listUsers`, `getUser`, `createUser`,
  `updateUser`, `deleteUser`), `bookService.js` (`listBooks`, `getBook`, `createBook`,
  `updateBook`, `deleteBook`), `borrowService.js` (`borrowBook`, `listMyLoans`, `returnLoan`,
  `renewLoan`, `listLoanHistory`, `listFines`), `reservationService.js` (`reserveBook`, `listMyReservations`,
  `cancelReservation`). A list endpoint's
  function resolves with `{ <items>, meta }` (e.g. `{ users, meta }`), keeping the pagination
  `meta` (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`).
- **Auth screens**: `/register` (`RegisterPage`): name, email, password and confirm password in a
  card (`rounded-xl border bg-card p-6 shadow-xs`), with a "Sign in" link below. On success
  `useRegister` stores the returned tokens and dispatches `signedIn(user)`; the page toasts and
  replaces the route with `/verify-email`. `/login` (`LoginPage`): email and password in the same
  card, a "Forgot password?" link right of the Password label, and a "Create an account" link
  below (`loginSchema`: the password is only required and bounded by `AUTH_LIMITS` in
  `src/constants/auth.js`, like the server, not checked against the registration rules). On
  success `useLogin` stores the tokens and dispatches `signedIn(user)`; the page replaces the
  route with `state.from` (set by `RequireAuth`) or `/books`, or `/verify-email` when
  `user.emailVerifiedAt` is empty. Wrong credentials, an inactive account and an unverified
  account past its grace period show the server's message in the root alert; for the last one
  (`EMAIL_NOT_VERIFIED`) the alert also holds a "Send a new verification link" button for the
  email that was submitted. Password inputs use `PasswordInput`
  (`src/core/PasswordInput.jsx`): an `Input` with an eye button that shows or hides the value
  (`aria-pressed`), taking every `Input` prop and `ref`.
- **Email verification**: `/verify-email` (`VerifyEmailPage`, open to everyone) has two modes.
  With `?token=…` (the emailed link) it renders `EmailLinkVerification`
  (`src/components/EmailLinkVerification.jsx`, keyed by the token), which sends the token once on
  mount (a ref stops StrictMode's second effect run: the token works one time only) through
  `useVerifyEmail`. That hook, when this browser holds a session, then calls `refreshSession()`
  and `getMe()` and dispatches `signedIn(user)`, because an access token issued before
  verification still says "unverified" (the server accepts it only on `GET /users/me`); a failed
  refresh doesn't fail the verification. The card shows a spinner, then "Email verified" with
  Continue to Folio / Sign in (signed out) / Continue (signed in as an account still unverified),
  or for `ACCOUNT_TOKEN_INVALID` / `VALIDATION_ERROR` `BadLinkCard` ("This link doesn't work") with "Send a new
  link" (signed in, unverified) or a way on; other errors use `ErrorState` with retry. Without a
  token a signed-out visitor goes to `/login`, a verified one to `/`, and an unverified one sees
  `CheckInboxCard` (`src/components/CheckInboxCard.jsx`): the email, the grace-period deadline
  (`user.emailVerification.deadline`, absolute and relative), an "I've verified, continue" button
  (`useRefreshSession`: refresh + `getMe`, then `signedIn`; the page then redirects in if
  verified, else an info toast; it uses `mutateAsync` because the redirect unmounts the card),
  a resend link and a "Sign out" link (no confirm dialog). The app stays closed to unverified
  users: `RequireVerifiedEmail` is unchanged. `ResendVerificationButton`
  (`src/components/ResendVerificationButton.jsx`, takes `email` and `Button` props) sends
  `POST /auth/verify-email/resend`, toasts, then stays disabled with a "Resend in Ns" countdown
  for `RESEND_LINK_COOLDOWN_SECONDS` (60, mirroring the server's cooldown, in
  `src/constants/auth.js`) via `useCooldown(seconds)` (`src/hooks/useCooldown.js`, returns
  `{ secondsLeft, start }`; resets on reload). `refreshSession()`, a named export of
  `httpClient.js`, refreshes the tokens now through the same shared single refresh as the 401
  path (a 401/403 signs out).
- **Password reset**: `/forgot-password` (`ForgotPasswordPage`, guests only): an email form
  (`forgotPasswordSchema`) sending `POST /auth/forgot-password` through `useForgotPassword`; on
  success the form is replaced by a "Check your email" card ("If an account exists for …", the
  1-hour validity), an outline "Resend link" button with the same 60 s `useCooldown` countdown,
  "Use a different email" (back to the form, value kept) and "Back to sign in" below.
  `/reset-password?token=…` (`ResetPasswordPage`, open to everyone): new and confirm password
  (`resetPasswordSchema`: `passwordField` + match) with the rules as a description, sending
  `POST /auth/reset-password` (`token`, `password`) through `useResetPassword`. The server signs
  out every session and returns no tokens, so the hook drops this browser's session on success
  (clear tokens, `signedOut()`, clear the query cache; no `POST /auth/logout`), and the page
  replaces the route with `/login` and toasts "Password updated. Sign in with your new
  password." A missing token, an `ACCOUNT_TOKEN_INVALID`, or a 422 with a `token` detail shows
  `BadLinkCard` with "Request a new link" (to `/forgot-password`); other errors go through
  `applyServerErrors`. `BadLinkCard` (`src/components/BadLinkCard.jsx`, props `description` and
  `children` for the action) is the shared "This link doesn't work" card of both link pages.
- **Profile details**: `ProfileDetailsForm` (`src/components/ProfileDetailsForm.jsx`), the
  first card on `/profile`, as in the prototype: the user's initials in an `info-soft` circle,
  "Personal details" and "Member since" (`createdAt`), then full name, a read-only email with a
  "Verified" badge, country code + phone side by side, address, city, state, country and postal
  code, in a 1/2/3-column grid, and a primary "Save changes" button. Its values come from the
  session user (`useCurrentUser`), not a query. Save stays disabled until a field differs from
  its starting value, and sends only the changed fields (`pickDirtyValues`) as `PATCH /users/me` through
  `useUpdateProfile`, which merges the returned user into the session with `userUpdated` (the
  response lacks `emailVerification`, which the merge keeps) and invalidates
  `QUERY_KEYS.users.all`. On success the form resets to the saved values and toasts "Profile
  updated"; errors go through `applyServerErrors`. `getInitials(name)` (`src/utils/user.js`,
  up to two initials) is shared with the sidebar footer.
- **Lists**: a paginated, filterable list keeps its search, filters, sort and page in the URL
  query (`useSearchParams`), parsed by a zod schema whose fields all `.catch` to their defaults,
  through one hook per list (`useUserListParams` in `src/hooks/useUserListParams.js`,
  `useBookListParams(schema)` in `src/hooks/useBookListParams.js`, which takes the schema so each
  book page ignores filters it doesn't show, `useLoanHistoryParams` in
  `src/hooks/useLoanHistoryParams.js`; all return `{ params, setParams }`; `setParams(changes, { replace })` merges the changes, goes back to page
  1 unless the page is what changed, and leaves default values out of the URL). The query hook
  (`useUsers(params)`) uses `placeholderData: keepPreviousData`, so the old rows stay, dimmed
  (`opacity-60`, `aria-busy`), while the next page loads; the first load shows `Skeleton` rows. A
  search box is `SearchInput` (`src/core/SearchInput.jsx`: an `Input` with a search icon; takes
  `value` (the search in the URL), `onSearch(text)` and `Input` props), which searches as you
  type through `useDebouncedValue(value, 300)` (`src/hooks/useDebouncedValue.js`) and follows
  `value` when it changes from outside; pages write it to the URL with `replace`. Filters are
  shadcn `Select`s, or a `ToggleGroup` for a few choices (`all` stands for "no filter", since
  Radix items can't have an empty value). A sort shown as a `Select` uses `sortBy:sortOrder` as
  each item's value. Shared
  table parts in `src/core/`: `SortableTableHead` (a header button with an up/down arrow and
  `aria-sort`; a column sorted for the first time goes A→Z for text, newest first for dates) and
  `TablePagination` ("Showing 21–40 of 132", a rows-per-page select of `PAGE_SIZE_OPTIONS`,
  Previous / Next). `src/constants/pagination.js` mirrors the server's `PAGINATION` and
  `SORT_ORDER` and holds `PAGE_SIZE_OPTIONS` (10, 20, 50). A page past the end is replaced by the
  last page. No results shows an `Empty`: "No users match" with "Clear filters" when filtering,
  else "No users yet".
- **Admin user list**: `/admin/users` (`AdminUsersPage`), as in the prototype: the title,
  `UserListToolbar` (`src/components/UserListToolbar.jsx`: search by name or email, Account type
  and Status selects) and `UsersTable` (`src/components/UsersTable.jsx`, shadcn `table` in a
  card): initials, the name linking to `/admin/users/:userId` and the email; an Admin
  (`info-soft`) or Member badge; Verified / Not verified; Active / Deactivated with a dot; last
  sign-in (relative, full date-time on hover, "Never" when empty); joined date. User (name), Last
  sign-in and Joined sort the list (default newest joined first). Calls `GET /users` through
  `useUsers`. Editing is on the user's page; no delete yet. The badge, verification and status cells are
  `AccountTypeBadge`, `EmailVerificationStatus` and `ActiveStatus` from
  `src/components/UserStatus.jsx`, shared with the user's page. The sort fields are `USER_SORT_FIELDS` /
  `USER_DEFAULT_SORT_BY` in `src/constants/user.js`, mirroring the server's.
- **Admin user page**: `/admin/users/:userId` (`AdminUserPage`; not in the prototype): an "All
  users" back link, then `UserDetails` (`src/components/UserDetails.jsx`): a header card
  (initials in an `info-soft` circle, name as the page's `h1`, email, the account type badge,
  verification and status), then "Contact & address" (phone, address, city, state, country,
  postal code; "Not set" when empty) and "Account" (email verified, last sign-in, joined, last
  updated, each as date + relative with the date-time on hover; user ID) cards, side by side
  from `lg`. It calls `GET /users/:id` through `useUser(userId, { enabled })`
  (`src/hooks/useUser.js`), whose `placeholderData` is the user's row from any cached list page
  (list rows have the same fields), so arriving from the list shows the user at once; without
  one, `UserDetailsSkeleton`. An id that fails `userIdSchema` (no request is sent) or a 404
  `NOT_FOUND`, even on a background refetch, shows a "User not found" `Empty` with "Back to
  users"; other first-load errors show `ErrorState`. `UserDetails` takes an `actions` node,
  shown at the end of the header card.
- **Edit user**: `EditUserDialog` (`src/components/EditUserDialog.jsx`), an outline "Edit" button
  in the header card of `/admin/users/:userId` (not in the prototype), opening a shadcn `Dialog`
  (scrolls inside when taller than the screen) with an "Account" set (full name, email, account
  type `Select`, "Account is active" `Switch`) and a "Contact & address" set (country code +
  phone, address, city, state, country, postal code). No password: only its owner changes it.
  Opening fills it from the user as shown; Save stays disabled until something changed and
  sends only the changed fields as `PATCH /users/:id` through `useUpdateUser`
  (`mutate({ userId, body })`), which puts the returned user in `QUERY_KEYS.users.detail(id)`,
  invalidates the lists and, when admins edit themselves, merges it into the session with
  `userUpdated` (a new email then sends them to `/verify-email`). On your own account the
  account type and status are disabled with "You can't change your own account type or
  status." (the server answers 403). An email different from the current one shows a
  `text-warning` "The new address will need to be verified." under the field. On success the
  dialog closes and toasts "<name> updated" (plus "They need to verify the new email address."
  when the email changed). A 409 `CONFLICT` goes on the email field; other errors go through
  `applyServerErrors`. It can't be closed while sending.
- **Delete user**: `DeleteUserDialog` (`src/components/DeleteUserDialog.jsx`), a `destructive`
  "Delete" button right of Edit in the header card of `/admin/users/:userId` (not in the
  prototype), opening a shadcn `AlertDialog` ("Delete <name>?", Cancel and a destructive Delete
  with a spinner while sending; it stays open and can't be closed until the request settles). It
  sends `DELETE /users/:id` through `useDeleteUser` (`mutate(userId)`), which drops the user from
  every cached list page, invalidates the lists and removes `QUERY_KEYS.users.detail(id)`; on a
  404 it invalidates that detail instead, so the page shows "User not found". On success the page
  replaces the route with `/admin/users` and toasts "<name> deleted"; an error closes the dialog
  and toasts the message. On your own account the button is disabled, with "You can't delete
  your own account" in a tooltip (the server answers 403).
- **Add user**: `CreateUserDialog` (`src/components/CreateUserDialog.jsx`), right of the
  `/admin/users` title, as in the prototype: an "Add user" button opening a shadcn `Dialog` with
  full name, email, temporary password (`PasswordInput`, the rules as a description), account
  type (`Select`, Member by default) and "Account is active" (`Switch`, on by default). It sends
  `POST /users` through `useCreateUser`, which invalidates `QUERY_KEYS.users.lists()`. On success
  the dialog closes and resets and toasts "<name> added". A 409 `CONFLICT` (email taken) goes on
  the email field; other errors go through `applyServerErrors`. Closing the dialog throws the
  input away; it can't be closed while sending. A dialog form gives its inputs prefixed ids
  (`create-user-name`) so they can't clash with the page's.
- **Catalogue**: `/books` (`BooksPage`), as in the prototype (without the fines banner, which
  comes with module F): "Catalogue" and its subtitle, `BookListToolbar`
  (`src/components/BookListToolbar.jsx`) with `withFilters`: search by title, author or ISBN, a
  Genre `Select` (All genres + `BOOK_GENRES` from `src/constants/book.js`), an All / Available /
  Unavailable `ToggleGroup` (`variant="outline"`, `spacing={0}`, the pressed item
  `bg-primary-soft text-primary`) and a Sort `Select` (Newest first, Title A–Z, Author A–Z,
  Published year); then `CatalogueTable` (`src/components/CatalogueTable.jsx`): a book-icon cover
  tile, the title linking to `/books/:bookId` and the author; genre; year (`—` when empty);
  `AvailabilityBadge`; an outline "View" button to the book's page. Calls `GET /books` through
  `useBooks(params)`. `AvailabilityBadge` (`src/components/BookStatus.jsx`) is Available
  (`primary-soft`) or Unavailable (muted), with a dot: the server only has `isAvailable`, so on
  loan and reserved are both Unavailable. `BOOK_SORT_FIELDS` / `BOOK_DEFAULT_SORT_BY` and
  `BOOK_LIMITS.SEARCH_MAX` in `src/constants/book.js` mirror the server's. No results: "No books
  match" with "Clear filters" when filtering, else "No books yet".
- **Admin books page**: `/admin/books` (`AdminBooksPage`), as in the prototype: "Manage books"
  and its subtitle, with `CreateBookDialog` on the right; `BookListToolbar` without filters
  (search and a Sort `Select` that adds Recently updated, Recently added being the default),
  `AdminBooksTable` (`src/components/AdminBooksTable.jsx`: title linking to `/books/:bookId` and
  author, ISBN, genre, year, `AvailabilityBadge`, and an Actions column with an outline pencil
  icon button (`aria-label` "Edit <title>") opening `EditBookDialog` and a destructive-tinted
  outline trash icon button (`aria-label` "Delete <title>") opening `DeleteBookDialog`) and
  `TablePagination`. Its URL query is parsed by `adminBookListParamsSchema`. Both book tables use
  `table-fixed`: the narrow columns have set widths (`w-20`…`w-44`), the book/title column takes
  the rest, and long titles, authors and genres are cut with `truncate` (full text in `title`). No results: "No books
  match" with "Clear search", else "No books yet".
- **Book page**: `/books/:bookId` (`BookDetailPage`), as in the prototype: a shadcn `Breadcrumb` ("Catalogue / <title>",
  always back to the catalogue, admins included), then `BookDetails`
  (`src/components/BookDetails.jsx`): the cover (a `5/7` image, a muted book-icon tile when it
  fails to load), `AvailabilityBadge` and a genre badge, the title as the page's `h1`, "by
  <author>", "About this book" (only when there is a description; line breaks kept) and an ISBN /
  Publisher / Published / Genre grid ("Not set" when empty). The cover URL comes from
  `getBookCoverUrl(book)` (`src/utils/book.js`): Project Gutenberg's cover for an ebook number,
  fixed to ebook 10 for every book until books carry their own number. It calls `GET /books/:id`
  through `useBook(bookId, { enabled })` (`src/hooks/useBook.js`), whose `placeholderData` is the
  book's row from any cached list page, so arriving from a list shows the book at once; without
  one, `BookDetailsSkeleton`. An id that fails `bookIdSchema` (no request is sent) or a 404
  `NOT_FOUND`, even on a background refetch, shows a "Book not found" `Empty` with "Back to
  catalogue"; other first-load errors show `ErrorState`. Admins also get an outline "Edit" button
  and a destructive "Delete" button right of the breadcrumb (once the book is shown) opening
  `EditBookDialog` and `DeleteBookDialog`; deleting there replaces the route with
  `/admin/books`.
- **Borrow a book**: `BorrowBookCard` (`src/components/BorrowBookCard.jsx`), passed to
  `BookDetails` as `children` (shown under the author) for every user, admins included, keyed by
  the book's id: a primary "Borrow for 15 days" button, an outline "Reserve" button right of it
  (see Reserve a book), a warning box
  (`bg-warning-soft text-warning`, `role="alert"`) and the rules line ("You can hold up to 3 books
  at a time… A reservation is kept for 30 days."; no held count). One click sends `POST /loans`
  through `useBorrowBook` (`mutate(bookId)`), which marks the cached book unavailable and
  drops the user's reservation of the book from `QUERY_KEYS.reservations.mine()` (borrowing collects it) and invalidates `QUERY_KEYS.books.all`, `QUERY_KEYS.loans.all` and `QUERY_KEYS.reservations.all`; a 404 or 409 refetches the book and the lists. On success
  it toasts "Borrowed “<title>”. Due back on <date>." and the page shows `BorrowedBanner`
  (`src/components/BorrowedBanner.jsx`, `role="status"`, `primary-soft`) above the book: "Borrowed.
  It’s due back on <date>." with a "Go to my loans" link, only while on that book. Every refusal
  is a 409 `CONFLICT` whose message says why (unpaid fines, overdue book, loan limit, already
  yours, lent out), so the card shows that message in the warning box until the next try; other
  errors toast. An unavailable book disables the button and the box says it's lent out or
  reserved. `LOAN_RULES` (`src/constants/loan.js`) mirrors the server's `LOAN_RULES` in
  `borrow.constants.js`: change both together.
- **Reserve a book**: the outline "Reserve" button in `BorrowBookCard`, as in the prototype. The
  server only reserves an available book: it holds it for the user for 30 days and marks it
  unavailable, and borrowing it collects the reservation. One click (no confirmation) sends
  `POST /reservations` through `useReserveBook` (`mutate(bookId)`), which marks the cached book
  unavailable and invalidates `QUERY_KEYS.books.all` and `QUERY_KEYS.reservations.all`; a 404 or
  409 refetches the book and the lists. Starting either action resets the other's result. On success it toasts "Reserved
  “<title>”. Collect it by <date>." and the page shows `ReservedBanner`
  (`src/components/ReservedBanner.jsx`, `role="status"`, `info-soft`) above the book: "Reserved
  for you. Collect it by <date>." (`expiresAt`) with a "See reservations" link to `/loans`, only
  while on that book; borrowing it then swaps it for `BorrowedBanner`. The book page also reads
  `useMyReservations`, so a book the user reserved earlier (after a reload, or from another
  page) shows the same banner. While the user holds a reservation of the book (just made, or in
  their list), `BorrowBookCard` gets `isReservedByMe`: Reserve stays disabled and Borrow stays
  enabled so they can collect it; anyone else sees it as an unavailable book. A 409 refusal shows its message in the warning box, like Borrow's; other
  errors toast. `RESERVATION_RULES` (`src/constants/reservation.js`) mirrors the server's in
  `reservation.constants.js`: change both together.
- **My loans**: `/loans` (`LoansPage`), the prototype's "On loan" and "Reservations" sections
  (no stat tiles yet): "My loans", then one `LoanCard`
  (`src/components/LoanCard.jsx`) per open loan from `GET /loans/me` through `useMyLoans`
  (soonest due first): a book-icon tile, the title linking to `/books/:bookId` and "<author> ·
  borrowed <date>", "Due" with the date and "N days left" or, when overdue, a `text-destructive`
  "N days overdue · Rs X so far", "Renewals" as `MAX_RENEWALS` bars (`bg-primary` when used) and
  "n of 3 used", and an outline "Renew" and a primary "Return" button. First load shows `LoanCardSkeleton`s; an error
  `ErrorState`; none a dashed `Empty` "Nothing on loan" with "Browse the catalogue".
  `getLoanStatus(loan, now)` (`src/utils/loan.js`: `isOverdue`, `daysLeft`, `daysOverdue`,
  `fineSoFar`, each part of a day counted as a day, like the server's `calculateFine`) and
  `pluralizeDays` drive the text. Below it, "Reservations": one `ReservationCard`
  (`src/components/ReservationCard.jsx`) per active reservation from `GET /reservations/me`
  through `useMyReservations` (soonest to expire first): a book-icon tile, the title linking to
  `/books/:bookId` and "<author> · reserved <date>", an `info-soft` "Ready to collect" pill with
  "Collect by <date> (N days left)" (`getReservationDaysLeft(reservation, now)` in
  `src/utils/reservation.js`, a part of a day counted as a day), an outline `text-destructive`
  "Cancel reservation" button and a primary "Borrow" button (`CollectReservationButton`,
  `src/components/CollectReservationButton.jsx`, not in the prototype): one click (no
  confirmation) sends `POST /loans` through `useBorrowBook`, which collects the reservation, so
  the card moves to "On loan"; it toasts "Borrowed “<title>”. Due back on <date>.", an error
  (e.g. a 409 for unpaid fines or an overdue book) toasts the message. The two sections load, fail and retry on their
  own: first load shows a `ReservationCardSkeleton`, an error `ErrorState`, none a dashed `Empty`
  "No reservations" ("Reserve an available book from its page to set it aside for 30 days.").
- **Cancel a reservation**: `CancelReservationDialog`
  (`src/components/CancelReservationDialog.jsx`, props `reservation` and `children`, the
  trigger), a shadcn `AlertDialog` ("Cancel your reservation of “<title>”?", "The book goes back
  on the shelf…"; "Keep it" and a destructive "Cancel reservation" with a spinner; it stays open
  and can't be closed until the request settles). It sends `POST /reservations/:id/cancel`
  through `useCancelReservation` (`mutate(reservationId)`, resolves with the cancelled
  reservation), which drops it from `QUERY_KEYS.reservations.mine()`, marks the cached book
  available and invalidates the reservations and books; a 404 or 409 (cancelled, collected or
  expired meanwhile) refetches them. On success: `toast.success("Cancelled your reservation of
“<title>”.")`; an error closes it and toasts the message.
- **Renew a book**: `RenewLoanButton` (`src/components/RenewLoanButton.jsx`, prop `loan`), the
  outline "Renew" button left of Return on each `LoanCard`, as in the prototype. One click (no
  confirmation) sends `POST /loans/:id/renew` through `useRenewLoan` (`mutate(loanId)`, resolves
  with the renewed loan), which swaps the loan into `QUERY_KEYS.loans.mine()` (new due date and
  renewal bars at once) and invalidates the loans; a 404 or 409 refetches them. A spinner shows
  while it runs. On success: `toast.success("Renewed “<title>”. Due back on <date>.")`; an error
  toasts the message. A loan the server would refuse is disabled with the reason in a tooltip:
  "All 3 renewals used", or, when overdue, "Overdue loans can’t be renewed. Return it instead".
- **Return a book**: `ReturnLoanDialog` (`src/components/ReturnLoanDialog.jsx`, props `loan` and
  `children`, the trigger), a shadcn `AlertDialog` ("Return “<title>”?"; an overdue loan says
  it will cost about Rs X; Cancel and a primary Return with a spinner; it stays open and can't
  be closed until the request settles). It sends `POST /loans/:id/return` through
  `useReturnLoan` (`mutate(loanId)`, resolves with `{ loan, fine }`), which drops the loan from
  `QUERY_KEYS.loans.mine()`, marks the cached book available and invalidates the loans and books;
  a 404 or 409 refetches the loans. On time: `toast.success("Returned “<title>”.")`; with a fine:
  `toast.warning("Returned “<title>” late. A fine of Rs <amount> was added.")` (the server's
  `fine.amount`). An error closes it and toasts the message.
- **History and fines**: `/history` (`HistoryPage`), as in the prototype: "History & fines",
  then `FinesSummary` (`src/components/FinesSummary.jsx`) and "Borrowing history". The two load,
  fail and retry on their own. `FinesSummary` calls `GET /loans/fines?status=unpaid&limit=10`
  through `useFines(params)` and shows "Unpaid fines" with `meta.summary.unpaidTotal` (big,
  `text-destructive` when above 0), a note (overdue books still out: "Plus about Rs X still
  growing…", charged on return; else "Pay it to borrow books again." or "You’re all paid up."),
  one line per unpaid fine ("<title> · N days late", the amount) and per `summary.accruing` loan
  ("N days late, still out"), and, while `unpaidTotal` is above 0, `PayFinesDialog`. First load
  shows `FinesSummarySkeleton`, an error `ErrorState`. The history is `LoanHistoryFilter`
  (`src/components/LoanHistoryFilter.jsx`: an All / On loan / Returned `ToggleGroup`), then
  `LoanHistoryTable` (`src/components/LoanHistoryTable.jsx`, `table-fixed`): book (title linking
  to `/books/:bookId`, author), borrowed, due, returned (the date, or an `info-soft` "On loan" /
  `destructive-soft` "Overdue" badge), renewals ("n of 3"), fine (amount with Paid / Unpaid
  badge, `text-destructive` when unpaid, or "None"), and `TablePagination`. It calls
  `GET /loans/history` through `useLoanHistory(params)` (newest borrowed first, the server's
  default; no sort control). No results: "Nothing on loan" / "Nothing returned yet" with "Show
  all" when filtered, else a dashed "No borrowing history yet" with "Browse the catalogue".
  `LOAN_HISTORY_STATUSES` and `FINE_STATUSES` (`src/constants/loan.js`) mirror the server's.
  `getDaysLate(dueAt, endAt)` and `formatRupees(amount)` (`Rs 1,250.50`, from a number or the
  API's decimal string) are in `src/utils/loan.js`.
- **Pay fines**: `PayFinesDialog` (`src/components/PayFinesDialog.jsx`, prop `total`), a primary
  "Pay Rs <total>" button in `FinesSummary`. There is no payment module yet, so it only opens a
  shadcn `AlertDialog` "Payment is coming soon" (paying online isn't available yet; the unpaid
  amount stays on the account) with an OK button. A TODO marks where the payment goes.
- **Add book**: `CreateBookDialog` (`src/components/CreateBookDialog.jsx`), as in the prototype:
  an "Add book" button opening a shadcn `Dialog` (scrolls inside when taller than the screen) with
  title and author (full width, marked `*`), ISBN and published year, publisher and genre (two
  columns from `sm`) and a description `Textarea`; the inputs are `BookFormFields`
  (`src/components/BookFormFields.jsx`, props `control`, `idPrefix`, `disabled`), shared with
  the edit form, and the empty values `EMPTY_BOOK_VALUES` (`src/utils/book.js`). It sends `POST /books` through
  `useCreateBook`, which invalidates `QUERY_KEYS.books.lists()`. On success the dialog closes and
  resets and toasts "“<title>” added". A 409 `CONFLICT` (ISBN taken) goes on the ISBN field;
  other errors go through `applyServerErrors`. Closing throws the input away; it can't be closed
  while sending.
- **Edit book**: `EditBookDialog` (`src/components/EditBookDialog.jsx`, props `book` and
  `children`, the trigger button), used by the `AdminBooksTable` row and the book page. The
  "Edit book" `Dialog` holds `BookFormFields` (ids `edit-book-*`) filled by `toBookFormValues(book)`
  (`src/utils/book.js`); availability isn't editable. The form is an inner component mounted only
  while the dialog is open, so it starts from the book as shown and a table keeps no idle forms.
  Save stays disabled until something changed and sends only the changed fields as
  `PATCH /books/:id` through `useUpdateBook` (`mutate({ bookId, body })`), which puts the
  returned book in `QUERY_KEYS.books.detail(id)` and invalidates the lists. On success the dialog
  closes and toasts "“<title>” updated". A 409 `CONFLICT` (ISBN another book has) goes on the
  ISBN field; other errors (a 404 for a book deleted meanwhile included) go through
  `applyServerErrors`. It can't be closed while sending.
- **Delete book**: `DeleteBookDialog` (`src/components/DeleteBookDialog.jsx`, props `book`,
  `children` (the trigger button) and `onDeleted`), used by the `AdminBooksTable` row and the
  book page (not in the prototype). A shadcn `AlertDialog` ("Delete “<title>”?", Cancel and a
  destructive Delete with a spinner; it stays open and can't be closed until the request
  settles) sends `DELETE /books/:id` through `useDeleteBook` (`mutate(bookId)`), which drops the
  book from every cached list page, invalidates the lists and removes
  `QUERY_KEYS.books.detail(id)`; on a 404 or 409 it invalidates that detail and the lists
  instead, so the page shows "Book not found" or the book as unavailable. On success it closes,
  toasts "“<title>” deleted" and calls `onDeleted`; an error closes it and toasts the message. An
  unavailable book (lent out or reserved, which the server refuses with a 409) gets the trigger
  disabled (`cloneElement`), with the reason in a tooltip.
- **Change password**: `ChangePasswordForm` (`src/components/ChangePasswordForm.jsx`), a card on
  `/profile` (`ProfilePage`, under the details card):
  current, new and confirm new password side by side (stacked below `md`), the password rules as
  a description, and an outline "Update password" button. It sends `PATCH /auth/password` through
  `useChangePassword`; the server keeps this session and signs out the others, so the tokens are
  untouched. On success the form resets and toasts "Password updated. Other devices were signed
  out." A 400 `BAD_REQUEST` (wrong current password) goes on the Current password field and
  focuses it; every other error goes through `applyServerErrors`.
- **Auth tokens**: `src/services/tokenStorage.js` keeps the access token in memory only and
  the refresh token in `localStorage` (`REFRESH_TOKEN_STORAGE_KEY` in `src/constants/auth.js`);
  `storeTokens(tokens)` takes the `tokens` object the API returns, `clearTokens()` drops both.
  The request interceptor sends `Authorization: Bearer <access token>` when there is one. On a
  401 with `TOKEN_EXPIRED`, or a 401 `UNAUTHORIZED` sent without a token while a refresh token is
  saved (after a reload), the client calls `POST /auth/refresh` once, shared by every request
  waiting on it (the server rotates refresh tokens and ends the session if one is used twice),
  then retries each request once. The refresh uses a separate bare axios instance, so it never
  triggers itself. If the refresh fails with 401/403, the tokens are cleared and `signedOut()`
  is dispatched, so the route guards send the user to `/login`; a network failure keeps them.
  Two tabs refreshing at the same moment can still end the session.
- **Sign out**: `SignOutButton` opens a shadcn `AlertDialog` ("Sign out?", Cancel / Sign out).
  Confirming navigates to `/login` (replace, no `state.from`, so the next person to sign in isn't
  sent to this user's page), then calls the function `useLogout()` returns, then toasts "Signed
  out". `useLogout` is local-first, not a mutation: it clears the tokens, dispatches
  `signedOut()` and clears the React Query cache at once, then calls `POST /auth/logout` with the
  saved refresh token in the background, ignoring a failure (the server session then lasts until
  that token expires). Always navigate before signing out, or `RequireAuth` redirects with
  `state.from`.
- **Dev sign-in tab**: `DevSignInTab` (`src/components/DevSignInTab.jsx`), dev only: `RootLayout`
  lazy-loads it when `config.devAccounts` has entries, so it shows on every page, fixed
  bottom-left (the Query Devtools button is bottom-right). A dashed warning-coloured "Dev ·
  <account type>" button opens a dropdown with the signed-in email, "Sign in as admin" / "Sign in
  as user" and "Sign out". Signing in is real (`POST /auth/login` with the seeded credentials),
  so every API call works: `useDevSignIn` (`src/hooks/useDevSignIn.js`) replaces the session
  without signing out first (the guards then redirect only if the new account can't see the
  page), clears the query cache and ends the previous server session in the background. The
  accounts come from the server seed (`SEED_ADMIN_*`, `SEED_USER_*`).
- **Session restore**: `useRestoreSession()` (`src/hooks/useRestoreSession.js`, called once in
  `App.jsx`) runs on page load when a refresh token is saved: it calls `GET /users/me` (whose 401
  makes `httpClient` refresh first) and dispatches `signedIn(user)`. Until it settles `App.jsx`
  renders `<PageLoader className="min-h-svh" />` instead of the `RouterProvider`, so the guards
  never see a half-restored session. A refused refresh clears the tokens (signed out); any other
  failure leaves the user signed out but keeps the token for the next load. The request is
  shared by StrictMode's second effect run.
- **Layouts**: `src/layouts/AppLayout.jsx` is the signed-in shell: shadcn's `SidebarProvider`,
  `AppSidebar` (`src/components/AppSidebar.jsx`) and a `SidebarInset` with a header holding the
  `SidebarTrigger` and the `ThemeToggle`, and the page in `<main>`. The inset has `min-w-0`, so
  the page never scrolls sideways: a table wider than the screen scrolls inside its own card.
  Vertically the browser scrolls the page (the sidebar is fixed) and the header is
  `sticky top-0 z-10 bg-background`, so it stays pinned. The sidebar follows the
  prototype: logo, a Library group (Catalogue, My loans, History & fines, Profile), an Admin group
  shown to admins only, and a footer with the user's initials, name, role and `SignOutButton`
  (`src/components/SignOutButton.jsx`: a log-out icon button with a "Sign out" tooltip, hidden
  while the sidebar is collapsed to icons). It collapses to icons on desktop (`Ctrl/Cmd+B`) and is a
  sheet on mobile; active items use `bg-primary-soft text-primary`. `src/layouts/AuthLayout.jsx`
  centres the signed-out pages in one column under the logo (the sidebar's teal book mark and
  "Folio").
- **Code style**: write new functions, components and hooks as arrow functions
  (`const BooksPage = () => { … }; export default BooksPage;`, `export const useX = () => …`).
  Files written before this rule (step 13's pages, guards, layouts, `AppSidebar`, and the older
  `core/ui/` files) still use `function` declarations; convert them only when asked.
- **Linting**: ESLint flat config in `eslint.config.js`: `@eslint/js` recommended,
  `eslint-plugin-react-hooks` (flat recommended), `eslint-plugin-react-refresh` (Vite preset),
  browser globals for `.js`/`.jsx` (Node globals for `*.config.js`), and the same extra rules as
  `server/` (`no-console`, `no-unused-vars` ignoring `_`-prefixed args, `prefer-const`, `eqeqeq`,
  `no-var`, `object-shorthand`). `src/core/ui/**` turns off
  `react-refresh/only-export-components`, since shadcn files export helpers next to components.
  `eslint-config-prettier` stays last. Ignores `node_modules/`, `dist/`, `coverage/`.
- **Editor**: VS Code, using the repo root's shared `.vscode/` (no `client/.vscode/`), so open
  the repo root. `settings.json` formats with Prettier on save and runs ESLint fixes on save
  (`eslint.workingDirectories: auto` finds `client/eslint.config.js`); `extensions.json`
  recommends ESLint, Prettier and EditorConfig. `launch.json`'s `client: Brave` config runs the
  `client: dev` task (`npm run dev`, in `tasks.json`) and then opens Brave on
  `http://localhost:5173` with the debugger attached. It is shared with `server/`: change it with both
  in mind.
- **Git hooks**: lint-staged only (no husky in `client/`). Git has one hooks folder per repo, so
  the client shares `server/.husky/`, which `server/`'s `prepare` script installs: run
  `npm install` in `server/` once to get the hooks. Its `pre-commit` runs each app's
  `npx lint-staged` only when that app has staged files. Client rules (in `package.json`):
  `*.{js,jsx}` → `eslint --fix` then `prettier --write`; `*.{json,md,css,html,yml,yaml}` →
  `prettier --write`. The hook is shared with `server/`: change it with both in mind.
- **Testing**: Vitest, configured in the `test` block of `vite.config.js` (same aliases and
  plugins as the app). Environment `jsdom`; a fixed `VITE_API_BASE_URL` of `/api/v1`, so tests
  never read a developer's `.env`; `restoreMocks` on; `passWithNoTests`, so `npm test` passes
  while there are none. Test files live only in `src/tests/`, mirroring the `src/` path of what
  they test (`src/tests/services/httpClient.test.js`), named `*.test.js` / `*.test.jsx`. Import
  `describe`, `it`, `expect`, `vi` from `vitest` (no globals). Support code is in
  `src/tests/support/`:
  - `setup.js` (runs before every test file): jest-dom matchers
    (`@testing-library/jest-dom/vitest`), `matchMedia` and `ResizeObserver` stubs for jsdom, the
    MSW server lifecycle, and after each test RTL `cleanup`, MSW handler reset, `clearTokens()`
    and `localStorage.clear()`.
  - `render.jsx`: `renderWithProviders(ui, { preloadedState, store, queryClient, route })`
    renders inside a fresh Redux store, a fresh React Query client (no retries), the
    `TooltipProvider` and a `MemoryRouter` at `route`; it returns RTL's result plus `user` (a
    `@testing-library/user-event` instance), `store` and `queryClient`. Query elements with
    `screen` from `@testing-library/react`, by role and label first.
  - `msw/`: API mocking with MSW. `server.js` is the `setupServer` instance; `handlers.js` holds
    the default happy-path handlers (empty until features call the API); `apiUrl(path)` builds
    a handler URL from an `API_PATHS` entry. A request with no handler fails the test
    (`onUnhandledRequest: 'error'`). Override per test with
    `server.use(http.get(apiUrl(...), () => HttpResponse.json(...)))` (`http`, `HttpResponse`
    from `msw`). Mock the network, not `httpClient` or services, so the interceptors run.
  - Coverage: `@vitest/coverage-v8` over `src/`, leaving out `src/core/ui/`, `main.jsx` and
    `src/tests/`.
- **Docker**: `Dockerfile` (two stages): `build` (`node:24-alpine`, `npm ci`, `npm run build`)
  and `runtime` (`nginxinc/nginx-unprivileged:stable-alpine`, non-root, port 8080) serving
  `dist/`. `VITE_API_BASE_URL` is a build arg (default `/api/v1`), since Vite bakes it into the
  bundle; change it by rebuilding. The nginx site is `nginx/default.conf.template`; the image's
  entrypoint fills in `API_UPSTREAM` (runtime env, default `http://api:3000`) at start. nginx
  proxies `/api/` to it unchanged (same origin, no CORS; resolved per request through Docker's
  DNS, so nginx starts while the API is down) with `X-Forwarded-Proto` set to the incoming
  header when an edge proxy sent one, else nginx's own `$scheme` (a `map` at the top of the
  template), answers `/healthz` (the image's
  `HEALTHCHECK`), caches `/assets/` for a year (hashed names), sends `index.html` with
  `no-cache`, and falls back to `index.html` for client-side routes. `nginx/security-headers.conf`
  (`nosniff`, `X-Frame-Options DENY`, `Referrer-Policy`) is included in each location; no CSP
  yet (the inline theme script in `index.html` would need a hash). `.dockerignore` keeps
  `node_modules/`, `dist/`, env files, `src/tests/` and dev tooling out of the build context.
  Compose: the `web` service in `server/docker-compose.yml` (`full` profile, built from
  `../client`, host port 8080, waits for a healthy `api`). In `server/`,
  `docker compose --profile full up -d --build` runs the whole stack, and the API's `CLIENT_URL`
  defaults to `http://localhost:8080` there. A new `VITE_*` variable also becomes a build arg in
  the `Dockerfile` and the compose `web` service.
- **README**: `README.md` is the human entry point: requirements, quick start, Docker, env
  variables, scripts and the folder tree, linking here for the standards. Keep it in step when
  a script, env variable or top-level folder changes.
- **Ignored**: `client/.gitignore` (dependencies, `dist/`, env files except `.env.example`, logs,
  OS/editor files, `coverage/`).

## 2. Non-negotiables

| Rule     | Detail                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language | **JavaScript only. Never TypeScript.**                                                                                                                                                                                                                                                                                                                                                                                      |
| Design   | The screens follow the prototype canvas above.                                                                                                                                                                                                                                                                                                                                                                              |
| Folders  | **Industry-standard, type-based folders inside `src/`, not modular**: `assets/`, `components/`, `config/`, `constants/`, `core/` (common components; shadcn/ui primitives in `core/ui/`), `helpers/`, `hooks/`, `layouts/`, `pages/`, `routes/`, `schemas/` (zod form schemas), `services/`, `store/`, `styles/`, `tests/`, `utils/` (shadcn's `cn()` lives here, no `lib/`). Ask before adding any other top-level folder. |

## 3. Chosen stack

Each row is added when its step in `SETUP_REMAINING.md` is decided.

| Concern         | Choice                                                     |
| --------------- | ---------------------------------------------------------- |
| Framework       | React                                                      |
| Rendering       | Single-page app (SPA): static files that call the LMS API  |
| Build tool      | Vite, with `@vitejs/plugin-react`                          |
| Package manager | npm (lockfile: `package-lock.json`)                        |
| Runtime         | Node 24 (`.nvmrc`, same as `server/`)                      |
| Linting         | ESLint (flat config), react-hooks + react-refresh plugins  |
| Editor          | VS Code, shared root `.vscode/`                            |
| Git hooks       | lint-staged, via the shared `server/.husky/` pre-commit    |
| Import aliases  | `@<folder>/*` per `src/` folder, plus `@/*` → `src/*`      |
| Styling         | Tailwind CSS v4, via `@tailwindcss/vite`                   |
| Class sorting   | `prettier-plugin-tailwindcss`                              |
| Design system   | shadcn/ui, `radix-vega` style (Radix UI primitives)        |
| Class merging   | `cn()` from shadcn's `cn` package                          |
| Design tokens   | Prototype palette as shadcn CSS variables, light + dark    |
| Fonts           | Inter + Space Grotesk, self-hosted via `@fontsource`       |
| Dark mode       | `.dark` class; light / dark / system, saved, no flash      |
| App-wide state  | Redux + Redux Toolkit (session + theme only)               |
| State effects   | React hooks (`useThemeSync`), slices stay pure             |
| Forms           | React Hook Form, validated on touch (`mode: 'onTouched'`)  |
| Form UI         | shadcn `field` parts + RHF `<Controller>`                  |
| Form resolver   | `zodResolver` from `@hookform/resolvers`                   |
| Form schemas    | zod, in `src/schemas/`, mirroring the server's rules       |
| Server errors   | `applyServerErrors`: fields + root alert                   |
| Server state    | TanStack Query (React Query)                               |
| Query defaults  | 1 min stale, smart retry ×2, refetch on focus              |
| Query keys      | `QUERY_KEYS` factory per resource, hierarchical            |
| Query devtools  | `@tanstack/react-query-devtools`, dev only                 |
| HTTP client     | axios instance in `services/`, unwraps the envelope        |
| API errors      | Own `ApiError` class (status, code, message, details)      |
| Auth tokens     | Access in memory, refresh in `localStorage`                |
| Token refresh   | On 401, single shared refresh, retry once                  |
| Routing         | React Router, data mode (`createBrowserRouter`)            |
| Route guards    | Pathless wrapper routes (`<Outlet />` / `<Navigate>`)      |
| Code splitting  | One lazy-loaded chunk per page route                       |
| Route paths     | `ROUTES` in `src/constants/routes.js`                      |
| App shell       | shadcn `Sidebar` (collapsible, mobile sheet)               |
| Validation      | zod (with React Hook Form; also validates the env)         |
| Env config      | `src/config/` zod schema, checked at startup               |
| Dev API access  | Vite dev-server proxy (same origin, no CORS in dev)        |
| Icons           | lucide-react                                               |
| Toasts          | Sonner                                                     |
| Error boundary  | React Router `errorElement` (root + inside each layout)    |
| Loading states  | shadcn `spinner` + `skeleton`, top navigation progress bar |
| Empty states    | shadcn `empty`                                             |
| Dates           | `Intl` (`src/utils/date.js`), no date library              |
| Testing         | Vitest + jsdom (tests only when explicitly asked)          |
| Component tests | React Testing Library, user-event, jest-dom                |
| API mocking     | MSW (`msw/node` in tests)                                  |
| Coverage        | `@vitest/coverage-v8`                                      |
| Container       | Docker, two stages: Node build → nginx (unprivileged)      |
| Web server      | nginx: SPA fallback, caching, `/api/` reverse proxy        |
| Compose         | `web` service in `server/docker-compose.yml` (`full`)      |
| Image env       | `VITE_*` as build args; `API_UPSTREAM` at runtime          |

## 4. Git & commits

- Branch per piece of work (`feat/<name>`, `chore/<name>`), never commit directly to `main`.
  The client setup happens on `chore/client-setup`, branched from `main`.
- Conventional Commits with the `client` scope, e.g. `chore(client): add eslint setup`.
- Each commit is small, builds and passes lint. It includes the matching updates to this file
  and to `SETUP_REMAINING.md`.
- Never commit `.env` files, secrets, `node_modules` or build output.
