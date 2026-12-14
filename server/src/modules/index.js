/**
 * Module registry (§5.2): the only place modules are instantiated and wired to each other.
 *
 * Create modules in dependency order and pass dependencies through constructors, e.g.
 * `new EnrollmentModule({ courseModule, userModule })`. `App` mounts `rootModules` at `/` and
 * `apiModules` under `config.app.apiPrefix`. Every module exposes `path` and `router`, and every
 * module except `docs` exposes `docs` (its `<module>.docs.js`, §8.7).
 */
import config from '#config/index.js';

import AuthModule from './auth/auth.module.js';
import BookModule from './book/book.module.js';
import BorrowModule from './borrow/borrow.module.js';
import DocsModule from './docs/docs.module.js';
import HealthModule from './health/health.module.js';
import ReservationModule from './reservation/reservation.module.js';
import UserModule from './user/user.module.js';

const healthModule = new HealthModule();
const userModule = new UserModule();
const authModule = new AuthModule({ userModule });
const bookModule = new BookModule();
const borrowModule = new BorrowModule({ userModule, bookModule });
const reservationModule = new ReservationModule({ userModule, bookModule, borrowModule });

/** Root modules with `docs` (the Swagger docs and the Bruno collection are built from them). */
export const documentedRootModules = Object.freeze([healthModule]);
/** API modules with `docs`. */
export const documentedApiModules = Object.freeze([
  authModule,
  userModule,
  bookModule,
  borrowModule,
  reservationModule,
]);

// Last: it documents every module above, and fails at startup if one has no docs.
const docsModule = config.docs.enabled
  ? new DocsModule({
      rootModules: documentedRootModules,
      apiModules: documentedApiModules,
      apiPrefix: config.app.apiPrefix,
    })
  : null;

/** Mounted at the root, unversioned (infrastructure endpoints, §10). */
export const rootModules = Object.freeze(
  docsModule ? [...documentedRootModules, docsModule] : documentedRootModules,
);

/** Mounted under `API_PREFIX`. */
export const apiModules = Object.freeze(documentedApiModules);
