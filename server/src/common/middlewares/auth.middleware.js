/**
 * Authentication and authorization middlewares (§14.2).
 *
 * - `authenticate`: requires `Authorization: Bearer <access token>` of a **verified** account and
 *   sets `req.user = { id, accountType, sessionId, emailVerified }` (`sessionId`: the refresh
 *   token family the access token was issued with, or `null`). A token of an unverified account
 *   (`ev` claim false) → 403 `EMAIL_NOT_VERIFIED`. It trusts the token until it expires and does
 *   not re-read the user, so a deactivated or deleted account keeps access for at most the access
 *   token lifetime (`JWT_ACCESS_EXPIRES_IN`). After verifying, the client refreshes to get a token
 *   with `ev: true`.
 * - `authenticateAllowUnverified`: the same, but also accepts unverified accounts. Only for the
 *   few routes an unverified user may use during the grace period (e.g. `GET /users/me`).
 * - `authorize(...accountTypes)`: 403 unless `req.user.accountType` is one of them. Always put it
 *   after `authenticate`.
 */
import {
  ACCOUNT_TYPE_VALUES,
  AUTH_MESSAGES,
  BEARER_SCHEME,
  ERROR_CODES,
  HTTP_STATUS,
} from '#common/constants/index.js';
import tokenService from '#common/services/token.service.js';
import ApiError from '#common/utils/ApiError.js';

/** `Bearer <token>`, scheme case-insensitive (RFC 7235), exactly one token. */
const BEARER_PATTERN = new RegExp(`^${BEARER_SCHEME}\\s+(\\S+)\\s*$`, 'i');

/**
 * Reads and verifies the Bearer token.
 * @param {import('express').Request} req
 * @returns {import('#common/services/token.service.js').AccessTokenPayload}
 * @throws {ApiError} 401 missing / invalid / expired token.
 */
function readAccessToken(req) {
  const header = req.get('authorization');
  if (!header) throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_MISSING);

  const match = BEARER_PATTERN.exec(header);
  if (!match) {
    throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
  }
  return tokenService.verifyAccessToken(match[1]);
}

/** @type {import('express').RequestHandler} */
export function authenticate(req, _res, next) {
  const user = readAccessToken(req);
  if (!user.emailVerified) {
    return next(
      new ApiError(HTTP_STATUS.FORBIDDEN, AUTH_MESSAGES.EMAIL_NOT_VERIFIED, {
        code: ERROR_CODES.EMAIL_NOT_VERIFIED,
      }),
    );
  }
  req.user = user;
  return next();
}

/** @type {import('express').RequestHandler} */
export function authenticateAllowUnverified(req, _res, next) {
  req.user = readAccessToken(req);
  return next();
}

/**
 * Builds the authorization middleware for one route. An unknown account type throws a
 * `TypeError` when the router is built, not on the first request.
 * @param {...string} accountTypes Values from `ACCOUNT_TYPES`.
 * @returns {import('express').RequestHandler}
 */
export function authorize(...accountTypes) {
  if (accountTypes.length === 0) {
    throw new TypeError('authorize: at least one account type is required');
  }
  const unknown = accountTypes.filter((type) => !ACCOUNT_TYPE_VALUES.includes(type));
  if (unknown.length > 0) {
    throw new TypeError(`authorize: unknown account type(s) ${unknown.join(', ')}`);
  }

  return function authorizeRequest(req, _res, next) {
    // Missing `req.user` means `authenticate` didn't run: treat it as unauthenticated.
    if (!req.user) return next(ApiError.unauthorized());
    if (!accountTypes.includes(req.user.accountType)) return next(ApiError.forbidden());
    return next();
  };
}
