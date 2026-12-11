import { API_PATHS } from '@constants/apiPaths.js';
import httpClient from '@services/httpClient.js';

// Calls to the server's auth endpoints. Each resolves with the response's `data` and rejects
// with an `ApiError`. React code uses them through the hooks in `src/hooks/`.

/**
 * `POST /auth/register`. Creates a `user` account, signs it in and emails a verification link.
 * @param {{ name: string, email: string, password: string }} body
 * @returns {Promise<{ user: object, tokens: object }>} `user.emailVerification` holds the
 *   verification status; `tokens` is the pair to pass to `storeTokens`.
 */
export const register = async (body) => {
  const { data } = await httpClient.post(API_PATHS.AUTH.REGISTER, body);
  return data;
};

/**
 * `POST /auth/login`. Checks the credentials and signs the user in.
 * @param {{ email: string, password: string }} body
 * @returns {Promise<{ user: object, tokens: object }>} Same shape as `register`.
 */
export const login = async (body) => {
  const { data } = await httpClient.post(API_PATHS.AUTH.LOGIN, body);
  return data;
};

/**
 * `POST /auth/logout`. Ends the server session the refresh token belongs to; needs no access
 * token, so it works after that has expired.
 * @param {{ refreshToken: string }} body
 * @returns {Promise<void>}
 */
export const logout = async (body) => {
  await httpClient.post(API_PATHS.AUTH.LOGOUT, body);
};

/**
 * `PATCH /auth/password`. Changes the signed-in user's password. The server keeps this session
 * and signs out every other one; the tokens held here stay valid.
 * @param {{ currentPassword: string, newPassword: string }} body
 * @returns {Promise<void>} Rejects with a 400 `BAD_REQUEST` when `currentPassword` is wrong.
 */
export const changePassword = async (body) => {
  await httpClient.patch(API_PATHS.AUTH.PASSWORD, body);
};

/**
 * `POST /auth/verify-email`. Verifies the email with the one-time token from the emailed link
 * (`/verify-email?token=…`). Needs no access token. An access token issued before still says
 * "unverified": refresh the session afterwards (`refreshSession`).
 * @param {{ token: string }} body
 * @returns {Promise<void>} Rejects with a 400 `ACCOUNT_TOKEN_INVALID` when the link is used,
 *   expired or wrong.
 */
export const verifyEmail = async (body) => {
  await httpClient.post(API_PATHS.AUTH.VERIFY_EMAIL, body);
};

/**
 * `POST /auth/verify-email/resend`. Emails a new verification link if the account exists, is
 * active and unverified, at most once a minute (the previous link stops working). Needs no access
 * token, so it works after the grace period too. The answer is the same in every case.
 * @param {{ email: string }} body
 * @returns {Promise<void>}
 */
export const resendVerification = async (body) => {
  await httpClient.post(API_PATHS.AUTH.RESEND_VERIFICATION, body);
};

/**
 * `POST /auth/forgot-password`. Emails a password reset link (`/reset-password?token=…`, valid
 * 1 hour) if the account exists and is active, at most once a minute. The answer is the same in
 * every case.
 * @param {{ email: string }} body
 * @returns {Promise<void>}
 */
export const forgotPassword = async (body) => {
  await httpClient.post(API_PATHS.AUTH.FORGOT_PASSWORD, body);
};

/**
 * `POST /auth/reset-password`. Sets a new password with the one-time token from the reset link.
 * The server also marks the email verified and signs out every session, this browser's too; no
 * tokens come back.
 * @param {{ token: string, password: string }} body
 * @returns {Promise<void>} Rejects with a 400 `ACCOUNT_TOKEN_INVALID` when the link is used,
 *   expired or wrong, and a 403 when the account is inactive.
 */
export const resetPassword = async (body) => {
  await httpClient.post(API_PATHS.AUTH.RESET_PASSWORD, body);
};
