/**
 * Module registry (§5.2): the only place modules are instantiated and wired to each other.
 *
 * Create modules in dependency order and pass dependencies through constructors, e.g.
 * `new EnrollmentModule({ courseModule, userModule })`. `App` mounts `rootModules` at `/` and
 * `apiModules` under `config.app.apiPrefix`. Every module exposes `path` and `router`.
 */
import AuthModule from './auth/auth.module.js';
import HealthModule from './health/health.module.js';
import UserModule from './user/user.module.js';

const healthModule = new HealthModule();
const userModule = new UserModule();
const authModule = new AuthModule({ userModule });

/** Mounted at the root, unversioned (infrastructure endpoints, §10). */
export const rootModules = Object.freeze([healthModule]);

/** Mounted under `API_PREFIX`. */
export const apiModules = Object.freeze([authModule, userModule]);
