// Mirrors the server's `LOAN_RULES` (server/src/modules/borrow/borrow.constants.js): change both
// together. The server enforces them; the client only shows them.

export const LOAN_RULES = Object.freeze({
  /** Open (not returned) loans a user may hold at a time. */
  MAX_OPEN_LOANS: 3,
  LOAN_PERIOD_DAYS: 15,
  MAX_RENEWALS: 3,
  /** Rupees per day (or part of a day) a book is kept past its due date. */
  FINE_PER_DAY: 20,
});

/** `?status=` values of `GET /loans/history`. Mirrors the server's `LOAN_HISTORY_STATUSES`. */
export const LOAN_HISTORY_STATUSES = Object.freeze({
  OPEN: 'open',
  RETURNED: 'returned',
});

/** `?status=` values of `GET /loans/fines`. Mirrors the server's `FINE_STATUSES`. */
export const FINE_STATUSES = Object.freeze({
  PAID: 'paid',
  UNPAID: 'unpaid',
});
