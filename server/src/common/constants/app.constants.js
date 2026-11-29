/**
 * App-wide constants that are not configurable per environment (those live in `#config`).
 */

/** Name used in every log line (`service`) and anywhere the server identifies itself. */
export const SERVICE_NAME = 'lms-server';

/** Header carrying the request id in both directions (§8.5). */
export const REQUEST_ID_HEADER = 'X-Request-Id';
