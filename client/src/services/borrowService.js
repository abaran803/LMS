import { generatePath } from 'react-router';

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

/**
 * `GET /loans/me` (any verified user). The signed-in user's open loans, soonest due first, each
 * with its `book` (`id`, `title`, `author`, `isbn`). At most `LOAN_RULES.MAX_OPEN_LOANS`, so no
 * pagination.
 * @returns {Promise<object[]>} `[]` when the user holds no books.
 */
export const listMyLoans = async () => {
  const { data } = await httpClient.get(API_PATHS.LOANS.MINE);
  return data;
};

/**
 * `POST /loans/:id/return` (the borrower, or an admin). Closes the loan and makes the book
 * available again; a late return creates an unpaid fine of `LOAN_RULES.FINE_PER_DAY` per day, or
 * part of a day, past `dueAt`. Someone else's or an unknown loan is a 404 `NOT_FOUND`, one
 * already returned a 409 `CONFLICT`.
 * @param {string} loanId
 * @returns {Promise<{ loan: object, fine: object | null }>} The closed loan, and its fine
 *   (`amount` in rupees as a decimal string), `null` when returned on time.
 */
export const returnLoan = async (loanId) => {
  const { data } = await httpClient.post(generatePath(API_PATHS.LOANS.RETURN, { loanId }));
  return data;
};

/**
 * `POST /loans/:id/renew` (the borrower, or an admin). Moves `dueAt` `LOAN_RULES.LOAN_PERIOD_DAYS`
 * days forward and adds one to `renewalCount`. An overdue loan, one already renewed
 * `LOAN_RULES.MAX_RENEWALS` times or one already returned is a 409 `CONFLICT` with its reason as
 * the message; someone else's or an unknown loan a 404 `NOT_FOUND`.
 * @param {string} loanId
 * @returns {Promise<object>} The renewed loan, with its `book` (`id`, `title`, `author`, `isbn`).
 */
export const renewLoan = async (loanId) => {
  const { data } = await httpClient.post(generatePath(API_PATHS.LOANS.RENEW, { loanId }));
  return data;
};

/**
 * `GET /loans/history` (any verified user). One page of the signed-in user's loans, open and
 * returned (or one kind, with `status`), newest borrowed first by default, each with its `book`
 * (`id`, `title`, `author`, `isbn`) and its `fine` (`null` when it cost none).
 * @param {{ page?: number, limit?: number, status?: string }} params `status` is one of
 *   `LOAN_HISTORY_STATUSES`; leave it out for both.
 * @returns {Promise<{ loans: object[], meta: object }>} `meta` is the pagination meta.
 */
export const listLoanHistory = async (params) => {
  const { data, meta } = await httpClient.get(API_PATHS.LOANS.HISTORY, { params });
  return { loans: data, meta };
};

/**
 * `GET /loans/fines` (any verified user). One page of the signed-in user's fines (paid, unpaid or
 * both, with `status`), newest first by default, each with its `loan` (and the loan's `book`).
 * `meta.summary` covers everything they owe, whatever the page or filter: `unpaidCount`,
 * `unpaidTotal`, and `accruing` (each overdue loan not returned yet, with the `amount` it would
 * cost if returned now) with `accruingTotal`. Amounts are rupees as decimal strings.
 * @param {{ page?: number, limit?: number, status?: string }} params `status` is one of
 *   `FINE_STATUSES`; leave it out for both.
 * @returns {Promise<{ fines: object[], meta: object }>}
 */
export const listFines = async (params) => {
  const { data, meta } = await httpClient.get(API_PATHS.LOANS.FINES, { params });
  return { fines: data, meta };
};
