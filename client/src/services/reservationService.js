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
