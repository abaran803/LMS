// localStorage key of the refresh token. The access token is kept in memory only.
export const REFRESH_TOKEN_STORAGE_KEY = 'refreshToken';

// Mirrors the server's `AUTH_LIMITS` (server/src/modules/auth/auth.constants.js): change both
// together.
export const AUTH_LIMITS = Object.freeze({
  // Login only bounds the password; it doesn't apply the registration rules, so a password set
  // under older rules still works.
  LOGIN_PASSWORD_MAX: 1024,
});

// Mirrors the server's `ACCOUNT_TOKEN_RESEND_COOLDOWN_MS`
// (server/src/modules/auth/auth.constants.js): it emails at most one link per account per minute.
// Change both together.
export const RESEND_LINK_COOLDOWN_SECONDS = 60;
