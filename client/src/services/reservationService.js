import { generatePath } from 'react-router';

import { API_PATHS } from '@constants/apiPaths.js';
import httpClient from '@services/httpClient.js';

// Calls to the server's reservation endpoints (`/reservations`). Each resolves with the response's
// `data` and rejects with an `ApiError`. React code uses them through the hooks in `src/hooks/`.

/**
 * `POST /reservations` (any verified user). Holds an available book for the signed-in user for
 * `RESERVATION_RULES.HOLD_PERIOD_DAYS` days and marks it unavailable; borrowing it collects the
 * reservation. Every refusal is a 409 `CONFLICT` with its reason as the message (already yours or
 * already reserved by you, an overdue book, unpaid fines, the limit, lent out or reserved); an
 * unknown book is a 404 `NOT_FOUND`, a deactivated account a 403 `FORBIDDEN`.
 * @param {string} bookId
 * @returns {Promise<object>} The new reservation (`id`, `status`, `dateReserved`, `expiresAt`…),
 *   with its `book` and `reservedBy` (`id`, `name`, `email`).
 */
export const reserveBook = async (bookId) => {
  const { data } = await httpClient.post(API_PATHS.RESERVATIONS.CREATE, { bookId });
  return data;
};

/**
 * `GET /reservations/me` (any verified user). The signed-in user's active reservations, soonest
 * to expire first, each with its `book`. One past `expiresAt` is left out even before the server
 * marks it expired. At most `LOAN_RULES.MAX_OPEN_LOANS`, so no pagination.
 * @returns {Promise<object[]>} `[]` when the user has none.
 */
export const listMyReservations = async () => {
  const { data } = await httpClient.get(API_PATHS.RESERVATIONS.MINE);
  return data;
};

/**
 * `POST /reservations/:id/cancel` (the reserver, or an admin). Closes an active reservation and
 * makes its book available again. Someone else's or an unknown reservation is a 404 `NOT_FOUND`;
 * one already cancelled, collected or expired a 409 `CONFLICT` with its reason as the message.
 * @param {string} reservationId
 * @returns {Promise<object>} The cancelled reservation, with its `book` (available again).
 */
export const cancelReservation = async (reservationId) => {
  const { data } = await httpClient.post(
    generatePath(API_PATHS.RESERVATIONS.CANCEL, { reservationId }),
  );
  return data;
};
