import { generatePath } from 'react-router';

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

/**
 * `GET /users` (admin). One page of users.
 * @param {{ page?: number, limit?: number, sortBy?: string, sortOrder?: string, search?: string,
 *   accountType?: string, isActive?: boolean }} params Left-out values use the server's defaults.
 * @returns {Promise<{ users: object[], meta: { page: number, limit: number, total: number,
 *   totalPages: number, hasNextPage: boolean, hasPrevPage: boolean } }>}
 */
export const listUsers = async (params) => {
  const { data, meta } = await httpClient.get(API_PATHS.USERS.LIST, { params });
  return { users: data, meta };
};

/**
 * `GET /users/:id` (admin). One user.
 * @param {string} userId
 * @returns {Promise<object>} The user (no `emailVerification`, which only `GET /users/me` adds).
 */
export const getUser = async (userId) => {
  const { data } = await httpClient.get(generatePath(API_PATHS.USERS.BY_ID, { userId }));
  return data;
};

/**
 * `POST /users` (admin). Creates an account of any type.
 * @param {{ name: string, email: string, password: string, accountType?: string,
 *   isActive?: boolean }} body The profile fields (`country`, `phoneNumber`…) are also accepted.
 * @returns {Promise<object>} The new user.
 */
export const createUser = async (body) => {
  const { data } = await httpClient.post(API_PATHS.USERS.CREATE, body);
  return data;
};

/**
 * `PATCH /users/:id` (admin). Updates any account: `name`, `email`, `accountType`, `isActive` and
 * the profile fields (`null` clears an optional one). Send at least one field, and `countryCode`
 * with `phoneNumber` together or not at all. An admin can't change their own `accountType` or
 * `isActive` (403); a new email is unverified until its owner verifies it.
 * @param {string} userId
 * @param {object} body
 * @returns {Promise<object>} The updated user.
 */
export const updateUser = async (userId, body) => {
  const { data } = await httpClient.patch(generatePath(API_PATHS.USERS.UPDATE, { userId }), body);
  return data;
};

/**
 * `DELETE /users/:id` (admin). Soft-deletes an account: it disappears from every read. An admin
 * can't delete their own account (403); a missing or already deleted user is a 404.
 * @param {string} userId
 * @returns {Promise<void>} No body (204).
 */
export const deleteUser = async (userId) => {
  await httpClient.delete(generatePath(API_PATHS.USERS.DELETE, { userId }));
};
