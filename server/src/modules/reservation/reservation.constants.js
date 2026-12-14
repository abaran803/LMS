import { DAY_MS, LOAN_RULES } from '#modules/borrow/borrow.constants.js';

export const RESERVATION_PATH = '/reservations';

/** `GET /reservations/me`: the signed-in user's active reservations. */
export const RESERVATION_ME_PATH = '/me';

export const RESERVATION_CANCEL_PATH = '/:id/cancel';

/** Library rules (SETUP_REMAINING.md → Library rules). */
export const RESERVATION_RULES = Object.freeze({
  /** Days the reserver has to collect (borrow) the book before the reservation expires. */
  HOLD_PERIOD_DAYS: 30,
  HOLD_PERIOD_MS: 30 * DAY_MS,
});

export const RESERVATION_MESSAGES = Object.freeze({
  RESERVED: 'Book reserved successfully',
  MY_RESERVATIONS_LISTED: 'Reservations fetched successfully',
  CANCELLED: 'Reservation cancelled successfully',
  RESERVATION_NOT_FOUND: 'Reservation not found',
  ALREADY_CANCELLED: 'This reservation has already been cancelled',
  ALREADY_COLLECTED: 'This reservation was collected: the book is on loan',
  RESERVATION_EXPIRED: 'This reservation has expired',
  BOOK_NOT_FOUND: 'Book not found',
  BOOK_UNAVAILABLE: 'This book is lent out or reserved',
  ALREADY_BORROWED: 'You already have this book',
  ALREADY_RESERVED: 'You have already reserved this book',
  LIMIT_REACHED: `You can borrow or reserve at most ${LOAN_RULES.MAX_OPEN_LOANS} books at a time`,
  OVERDUE_LOANS: 'Return your overdue books before reserving a book',
  UNPAID_FINES: 'Pay your outstanding fines before reserving a book',
  ACCOUNT_INACTIVE: 'This account is deactivated',
});
