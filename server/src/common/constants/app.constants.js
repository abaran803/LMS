/**
 * App-wide constants that are not configurable per environment (those live in `#config`).
 */

/** Name used in every log line (`service`) and anywhere the server identifies itself. */
export const SERVICE_NAME = 'lms-server';

/** Header carrying the request id in both directions (§8.5). */
export const REQUEST_ID_HEADER = 'X-Request-Id';

/** Max time a graceful shutdown may take before the process is force-exited (§8.6). */
export const SHUTDOWN_TIMEOUT_MS = 10_000;

/**
 * Keep idle sockets open slightly longer than typical load-balancer idle timeouts (60s), so the
 * LB never reuses a socket the server has just closed (§8.6). `headersTimeout` must be larger.
 */
export const KEEP_ALIVE_TIMEOUT_MS = 65_000;
export const HEADERS_TIMEOUT_MS = 66_000;
