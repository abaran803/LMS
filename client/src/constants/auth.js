// localStorage key of the refresh token. The access token is kept in memory only.
export const REFRESH_TOKEN_STORAGE_KEY = 'refreshToken';

// Mirrors the server's `AUTH_LIMITS` (server/src/modules/auth/auth.constants.js): change both
// together.
export const AUTH_LIMITS = Object.freeze({
  // Login only bounds the password; it doesn't apply the registration rules, so a password set
  // under older rules still works.
  LOGIN_PASSWORD_MAX: 1024,
});
