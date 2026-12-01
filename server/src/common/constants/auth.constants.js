/**
 * Token and authentication constants shared by `TokenService` and the auth middlewares (§14.2).
 */

/** Value of the `type` claim. Verification rejects a token of the other type. */
export const TOKEN_TYPES = Object.freeze({
  ACCESS: 'access',
  REFRESH: 'refresh',
});

/** Scheme in `Authorization: Bearer <token>` and in the `tokenType` of issued tokens. */
export const BEARER_SCHEME = 'Bearer';

/**
 * Only algorithm used to sign and accepted on verify. Pinning it on verify blocks
 * algorithm-confusion tokens (e.g. `alg: none`).
 */
export const JWT_ALGORITHM = 'HS256';

export const AUTH_MESSAGES = Object.freeze({
  TOKEN_MISSING: 'Authentication required',
  TOKEN_EXPIRED: 'Token has expired',
  TOKEN_INVALID: 'Token is invalid',
});
