/**
 * Stable, machine-readable error codes sent as `error.code` (§8.3). Clients branch on these,
 * so never rename or reuse one; add a new code instead.
 */
export const ERROR_CODES = Object.freeze({
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  // Auth (§14.2)
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  /** Access token of an unverified account, or sign-in after the verification grace period. */
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  /** Email verification / password reset link that is unknown, used, expired or outdated. */
  ACCOUNT_TOKEN_INVALID: 'ACCOUNT_TOKEN_INVALID',
  ALREADY_BORROWED: 'ALREADY_BORROWED',
  ALREADY_RESERVED: 'ALREADY_RESERVED',
  LOAN_OVERDUE: 'LOAN_OVERDUE',
  UNPAID_FINE: 'UNPAID_FINE',
  LOAN_LIMIT_REACHED: 'LOAN_LIMIT_REACHED',
  BOOK_UNAVAILABLE: 'BOOK_UNAVAILABLE',
});
