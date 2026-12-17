/**
 * Rate limiters (§11), built on `express-rate-limit`.
 *
 * - `apiRateLimiter`: the global limiter, mounted once by `App` on `config.app.apiPrefix` (so
 *   `/health` is never throttled). Window and max come from `RATE_LIMIT_WINDOW_MS` /
 *   `RATE_LIMIT_MAX`.
 * - `authRateLimiter`: the stricter preset for credential endpoints (register, login, ...). Add
 *   it per route, before `validate()`. It counts on top of the global limiter.
 *
 * Clients are keyed by `req.ip` (correct when `TRUST_PROXY_HOPS` matches the proxies in front; IPv6
 * addresses are grouped by /56 subnet by the library). Counters live in the default in-memory
 * store, so they are per process and reset on restart: switch to a shared store (e.g. Redis)
 * before running more than one instance. Every limiter is skipped when `NODE_ENV=test`.
 */
import rateLimit from 'express-rate-limit';

import {
  AUTH_RATE_LIMIT_MAX,
  AUTH_RATE_LIMIT_WINDOW_MS,
  ERROR_CODES,
  HTTP_STATUS,
} from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';
import config from '#config/index.js';

const MESSAGES = Object.freeze({
  API: 'Too many requests, please try again later',
  AUTH: 'Too many attempts, please try again later',
});

/**
 * Builds a limiter that sends the standard 429 error envelope through `errorHandler` (so the
 * response carries `RATE_LIMITED` and the request id, and pino-http logs it) and the IETF
 * `RateLimit` / `RateLimit-Policy` headers (draft 8) instead of the legacy `X-RateLimit-*` ones.
 * @param {{ name: string, windowMs: number, max: number, message: string }} options
 *   `name` is the policy name shown in the `RateLimit` headers.
 * @returns {import('express').RequestHandler}
 */
function createRateLimiter({ name, windowMs, max, message }) {
  return rateLimit({
    windowMs,
    limit: max,
    identifier: name,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (_req, _res, next) => {
      next(
        new ApiError(HTTP_STATUS.TOO_MANY_REQUESTS, message, { code: ERROR_CODES.RATE_LIMITED }),
      );
    },
  });
}

export const apiRateLimiter = createRateLimiter({
  name: 'api',
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: MESSAGES.API,
});

export const authRateLimiter = createRateLimiter({
  name: 'auth',
  windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
  max: AUTH_RATE_LIMIT_MAX,
  message: MESSAGES.AUTH,
});
