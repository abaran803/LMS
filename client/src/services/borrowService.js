import { API_PATHS } from '@constants/apiPaths.js';
import httpClient from '@services/httpClient.js';

// Calls to the server's borrow endpoints (`/loans`). Each resolves with the response's `data` and
// rejects with an `ApiError`. React code uses them through the hooks in `src/hooks/`.

/**
 * `POST /loans` (any verified user). Lends the book to the signed-in user for
 * `LOAN_RULES.LOAN_PERIOD_DAYS` days and marks it unavailable. Every refusal is a 409 `CONFLICT`
 * with its reason as the message (already yours, an overdue book, unpaid fines, the loan limit,
 * lent out or reserved); an unknown book is a 404 `NOT_FOUND`, a deactivated account a 403
 * `FORBIDDEN`.
 * @param {string} bookId
 * @returns {Promise<object>} The new loan (`id`, `bookId`, `borrowedAt`, `dueAt`,
 *   `renewalCount`, `returnedAt`…), with its `book` (`id`, `title`, `author`, `isbn`).
 */
export const borrowBook = async (bookId) => {
  const { data } = await httpClient.post(API_PATHS.LOANS.CREATE, { bookId });
  return data;
};
