/**
 * Authentication and authorization middlewares (§14.2).
 *
 * - `authenticate`: requires `Authorization: Bearer <access token>` and sets
 *   `req.user = { id, accountType, sessionId }` (`sessionId`: the refresh token family the
 *   access token was issued with, or `null`). It trusts the token until it expires and does not re-read
 *   the user, so a deactivated or deleted account keeps access for at most the access token
 *   lifetime (`JWT_ACCESS_EXPIRES_IN`).
 * - `authorize(...accountTypes)`: 403 unless `req.user.accountType` is one of them. Always put it
 *   after `authenticate`.
 */
import {
  ACCOUNT_TYPE_VALUES,
  AUTH_MESSAGES,
  BEARER_SCHEME,
  ERROR_CODES,
} from '#common/constants/index.js';
import tokenService from '#common/services/token.service.js';
import ApiError from '#common/utils/ApiError.js';

/** `Bearer <token>`, scheme case-insensitive (RFC 7235), exactly one token. */
const BEARER_PATTERN = new RegExp(`^${BEARER_SCHEME}\\s+(\\S+)\\s*$`, 'i');

/** @type {import('express').RequestHandler} */
export function authenticate(req, _res, next) {
  const header = req.get('authorization');
  if (!header) return next(ApiError.unauthorized(AUTH_MESSAGES.TOKEN_MISSING));

  const match = BEARER_PATTERN.exec(header);
  if (!match) {
    return next(ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID));
  }

  req.user = tokenService.verifyAccessToken(match[1]);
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
