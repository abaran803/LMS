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
