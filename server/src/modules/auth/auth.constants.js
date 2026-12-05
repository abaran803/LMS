export const AUTH_PATH = '/auth';
export const AUTH_REGISTER_PATH = '/register';
export const AUTH_LOGIN_PATH = '/login';
export const AUTH_REFRESH_PATH = '/refresh';
export const AUTH_PASSWORD_PATH = '/password';
export const AUTH_LOGOUT_PATH = '/logout';
export const AUTH_VERIFY_EMAIL_PATH = '/verify-email';
export const AUTH_RESEND_VERIFICATION_PATH = '/verify-email/resend';
export const AUTH_FORGOT_PASSWORD_PATH = '/forgot-password';
export const AUTH_RESET_PASSWORD_PATH = '/reset-password';

/**
 * Pages of the web client that the email links open, under `CLIENT_URL`, with the one-time token
 * as `?token=`. The page reads it and calls the matching API endpoint.
 */
export const CLIENT_LINK_PATHS = Object.freeze({
  VERIFY_EMAIL: '/verify-email',
  RESET_PASSWORD: '/reset-password',
});
export const CLIENT_LINK_TOKEN_PARAM = 'token';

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

/** Prisma Client delegate name of `model AccountToken`. */
export const ACCOUNT_TOKEN_MODEL = 'accountToken';

/** Mirrors the Prisma `enum AccountTokenType`: change both together. */
export const ACCOUNT_TOKEN_TYPES = Object.freeze({
  EMAIL_VERIFICATION: 'email_verification',
  PASSWORD_RESET: 'password_reset',
});

/** Fields read back from `account_tokens`. Internal only: never sent to clients. */
export const ACCOUNT_TOKEN_SELECT = Object.freeze({
  id: true,
  userId: true,
  type: true,
  email: true,
  expiresAt: true,
  usedAt: true,
  createdAt: true,
});

const HOUR_MS = 60 * 60 * 1000;

/** How long an emailed link works, per token type. */
export const ACCOUNT_TOKEN_TTL_MS = Object.freeze({
  [ACCOUNT_TOKEN_TYPES.EMAIL_VERIFICATION]: 24 * HOUR_MS,
  // Short: a reset link is as good as the password while it lives.
  [ACCOUNT_TOKEN_TYPES.PASSWORD_RESET]: HOUR_MS,
});

/**
 * Minimum time between two emails of the same type to one account. The per-IP limiter doesn't
 * stop someone spreading requests over many IPs to flood one inbox; this does.
 */
export const ACCOUNT_TOKEN_RESEND_COOLDOWN_MS = 60 * 1000;

/** One-time tokens are base64url (`TokenService#generateOneTimeToken`). */
export const ACCOUNT_TOKEN_PATTERN = /^[\w-]+$/;

export const AUTH_LIMITS = Object.freeze({
  /**
   * Upper bound on the login password, only to cap the work per request. Login doesn't apply the
   * registration rules (`passwordField`), so a password set under older rules still works. Also
   * bounds `currentPassword` on password change.
   */
  LOGIN_PASSWORD_MAX: 1024,
  /** A signed JWT is a few hundred characters; anything far longer is not one of ours. */
  REFRESH_TOKEN_MAX: 2048,
  /** Generated tokens are 43 characters; the margin leaves room for a longer format later. */
  ACCOUNT_TOKEN_MAX: 128,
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
  EMAIL_VERIFIED: 'Email verified successfully',
  // The same answer whether or not the account exists, so these endpoints can't be used to find
  // out which emails are registered.
  VERIFICATION_EMAIL_REQUESTED:
    'If an unverified account exists for this email, a verification link has been sent',
  PASSWORD_RESET_REQUESTED:
    'If an account exists for this email, a password reset link has been sent',
  ACCOUNT_TOKEN_INVALID: 'This link is invalid or has expired',
  GRACE_PERIOD_OVER: 'Verify your email address to sign in: the verification period has ended',
  INVALID_TOKEN_FORMAT: '{#label} is not a valid token',
  /** Logged (not sent). */
  ACCOUNT_TOKEN_EMAIL_FAILED: 'Could not issue or send an account email',
  /** Logged (not sent) when a revoked refresh token is presented again. */
  REFRESH_TOKEN_REUSED: 'Revoked refresh token reused; session revoked',
});
