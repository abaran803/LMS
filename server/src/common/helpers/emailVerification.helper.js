/**
 * Email verification status of an account (pure, no I/O).
 */
import { EMAIL_VERIFICATION_GRACE_PERIOD_MS } from '#common/constants/index.js';

const MS_PER_SECOND = 1000;

/**
 * @typedef {object} EmailVerificationStatus
 * @property {boolean} isVerified
 * @property {Date | null} verifiedAt
 * @property {Date | null} deadline End of the sign-in grace period; `null` once verified.
 * @property {number | null} secondsRemaining Until `deadline`, never below 0 (for a countdown;
 *   clients should prefer `deadline` and their own clock). `null` once verified.
 * @property {boolean} isGracePeriodOver Unverified and past `deadline`: sign-in is refused.
 */

/**
 * @param {{ emailVerifiedAt: Date | null, createdAt: Date }} user
 * @param {Date} [now]
 * @returns {EmailVerificationStatus}
 */
export function getEmailVerificationStatus({ emailVerifiedAt, createdAt }, now = new Date()) {
  if (emailVerifiedAt) {
    return {
      isVerified: true,
      verifiedAt: emailVerifiedAt,
      deadline: null,
      secondsRemaining: null,
      isGracePeriodOver: false,
    };
  }

  const deadline = new Date(createdAt.getTime() + EMAIL_VERIFICATION_GRACE_PERIOD_MS);
  const remainingMs = Math.max(0, deadline.getTime() - now.getTime());
  return {
    isVerified: false,
    verifiedAt: null,
    deadline,
    secondsRemaining: Math.floor(remainingMs / MS_PER_SECOND),
    isGracePeriodOver: remainingMs === 0,
  };
}

/**
 * The user with its `emailVerification` status added, as sent by `/users/me` and the auth
 * endpoints. Doesn't mutate `user`.
 * @template {{ emailVerifiedAt: Date | null, createdAt: Date }} T
 * @param {T} user
 * @param {Date} [now]
 * @returns {T & { emailVerification: EmailVerificationStatus }}
 */
export function withEmailVerification(user, now) {
  return { ...user, emailVerification: getEmailVerificationStatus(user, now) };
}
