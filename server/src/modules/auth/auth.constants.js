export const AUTH_PATH = '/auth';
export const AUTH_REGISTER_PATH = '/register';
export const AUTH_LOGIN_PATH = '/login';
export const AUTH_REFRESH_PATH = '/refresh';
export const AUTH_PASSWORD_PATH = '/password';
export const AUTH_LOGOUT_PATH = '/logout';

/** Prisma Client delegate name of `model RefreshToken`. */
export const REFRESH_TOKEN_MODEL = 'refreshToken';

/** Fields read back from `refresh_tokens`. Internal only: never sent to clients. */
export const REFRESH_TOKEN_SELECT = Object.freeze({
  id: true,
  userId: true,
  familyId: true,
  expiresAt: true,
  revokedAt: true,
});

export const AUTH_LIMITS = Object.freeze({
  /**
   * Upper bound on the login password, only to cap the work per request. Login doesn't apply the
   * registration rules (`passwordField`), so a password set under older rules still works. Also
   * bounds `currentPassword` on password change.
   */
  LOGIN_PASSWORD_MAX: 1024,
  /** A signed JWT is a few hundred characters; anything far longer is not one of ours. */
  REFRESH_TOKEN_MAX: 2048,
});

/** Response and error messages of the auth endpoints. Token errors are in `AUTH_MESSAGES`. */
export const AUTH_MODULE_MESSAGES = Object.freeze({
  REGISTERED: 'Registered successfully',
  LOGGED_IN: 'Logged in successfully',
  REFRESHED: 'Tokens refreshed successfully',
  INVALID_CREDENTIALS: 'Invalid email or password',
  ACCOUNT_INACTIVE: 'This account has been deactivated',
  INCORRECT_CURRENT_PASSWORD: 'Current password is incorrect',
  PASSWORD_UNCHANGED: 'newPassword must differ from currentPassword',
  /** Logged (not sent) when a revoked refresh token is presented again. */
  REFRESH_TOKEN_REUSED: 'Revoked refresh token reused; session revoked',
});
