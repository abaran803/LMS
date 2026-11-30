/**
 * App-wide constants that are not configurable per environment (those live in `#config`).
 */

/** Name used in every log line (`service`) and anywhere the server identifies itself. */
export const SERVICE_NAME = 'lms-server';

/** Header carrying the request id in both directions (§8.5). */
export const REQUEST_ID_HEADER = 'X-Request-Id';

/** An incoming request id is reused only if it matches this; otherwise a UUID is generated. */
export const REQUEST_ID_PATTERN = /^[\w-]{1,128}$/;

/** Max size of JSON and urlencoded request bodies (§11). Larger bodies get 413. */
export const BODY_LIMIT = '1mb';

/** Root path of the unversioned health endpoints (§10). Not auto-logged by pino-http (§8.5). */
export const HEALTH_PATH = '/health';

/** Max time a graceful shutdown may take before the process is force-exited (§8.6). */
export const SHUTDOWN_TIMEOUT_MS = 10_000;

/**
 * Keep idle sockets open slightly longer than typical load-balancer idle timeouts (60s), so the
 * LB never reuses a socket the server has just closed (§8.6). `headersTimeout` must be larger.
 */
export const KEEP_ALIVE_TIMEOUT_MS = 65_000;
export const HEADERS_TIMEOUT_MS = 66_000;

/**
 * Stricter limiter preset for credential endpoints (register, login, ...) (§11): 10 attempts
 * per IP per 15 minutes. Not env-configurable on purpose, so a deploy can't loosen it by
 * accident. The global API limiter is configured with `RATE_LIMIT_*` in `#config`.
 */
export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const AUTH_RATE_LIMIT_MAX = 10;
