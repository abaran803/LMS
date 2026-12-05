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

/**
 * How long after registration an unverified account may still sign in (3 days). During it the
 * access tokens are restricted (`authenticate` rejects them, `authenticateAllowUnverified`
 * accepts them); after it, login and refresh are refused until the email is verified.
 */
export const EMAIL_VERIFICATION_GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;

export const AUTH_MESSAGES = Object.freeze({
  TOKEN_MISSING: 'Authentication required',
  TOKEN_EXPIRED: 'Token has expired',
  TOKEN_INVALID: 'Token is invalid',
  EMAIL_NOT_VERIFIED: 'Verify your email address to continue',
});
