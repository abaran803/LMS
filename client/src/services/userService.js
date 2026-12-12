import { API_PATHS } from '@constants/apiPaths.js';
import httpClient from '@services/httpClient.js';

// Calls to the server's user endpoints. Each resolves with the response's `data` and rejects
// with an `ApiError`. React code uses them through the hooks in `src/hooks/`.

/**
 * `GET /users/me`. The signed-in user, also open to an unverified account in its grace period.
 * @returns {Promise<object>} The user, with `emailVerification` like the auth endpoints.
 */
export const getMe = async () => {
  const { data } = await httpClient.get(API_PATHS.USERS.ME);
  return data;
};

/**
 * `PATCH /users/me`. Updates the signed-in user's profile fields (`name`, `country`, `state`,
 * `city`, `address`, `postalCode`, `countryCode`, `phoneNumber`; `null` clears an optional one).
 * Send at least one field, and `countryCode` with `phoneNumber` together or not at all.
 * @param {object} body
 * @returns {Promise<object>} The updated user, without `emailVerification`.
 */
export const updateMe = async (body) => {
  const { data } = await httpClient.patch(API_PATHS.USERS.ME, body);
  return data;
};
