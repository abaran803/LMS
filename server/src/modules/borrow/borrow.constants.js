import { BOOK_PUBLIC_SELECT } from '#modules/book/book.constants.js';

/** Prisma Client delegate name of `model Loan`. */
export const LOAN_MODEL = 'loan';
/** Prisma Client delegate name of `model Fine`. */
export const FINE_MODEL = 'fine';
/** Prisma Client delegate name of `model Reservation`. */
export const RESERVATION_MODEL = 'reservation';

export const BORROW_PATH = '/loans';

/** `GET /loans/me`: the signed-in user's open loans. */
export const BORROW_ME_PATH = '/me';

/** `GET /loans/history`: a user's loans, open and returned, each with its fine. */
export const BORROW_HISTORY_PATH = '/history';

/** `GET /loans/fines`: a user's fines, with the unpaid total and what overdue loans would cost. */
export const BORROW_FINES_PATH = '/fines';

export const BORROW_RETURN_PATH = '/:id/return';

export const BORROW_RENEW_PATH = '/:id/renew';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Library rules (SETUP_REMAINING.md → Library rules). */
export const LOAN_RULES = Object.freeze({
  /**
   * Books a user may hold at a time, each a different book: open (not returned) loans plus active
   * reservations together.
   */
  MAX_OPEN_LOANS: 3,
  LOAN_PERIOD_DAYS: 15,
  LOAN_PERIOD_MS: 15 * DAY_MS,
  /** Also the DB CHECK `loans_renewal_count_check`: change both together. */
  MAX_RENEWALS: 3,
  /** Rupees per day (or part of a day) a book is kept past its due date. */
  FINE_PER_DAY: 20,
});

/** The book fields embedded in a loan, so a client can show it without a second request. */
const LOAN_BOOK_SELECT = Object.freeze({
  id: true,
  title: true,
  author: true,
  isbn: true,
});

/** Fields any API response may contain. */
export const LOAN_PUBLIC_SELECT = Object.freeze({
  id: true,
  userId: true,
  bookId: true,
  borrowedAt: true,
  dueAt: true,
  renewalCount: true,
  returnedAt: true,
  createdAt: true,
  updatedAt: true,
  book: { select: LOAN_BOOK_SELECT },
});

export const FINE_PUBLIC_SELECT = Object.freeze({
  id: true,
  userId: true,
  loanId: true,
  amount: true,
  paidAt: true,
  createdAt: true,
  updatedAt: true,
});

/** A history entry: the loan with its book and its fine (`null` when it cost none). */
export const LOAN_HISTORY_SELECT = Object.freeze({
  ...LOAN_PUBLIC_SELECT,
  fine: { select: FINE_PUBLIC_SELECT },
});

/** `?status=` values of `GET /loans/history`. Without it, both. */
export const LOAN_HISTORY_STATUSES = Object.freeze({
  OPEN: 'open',
  RETURNED: 'returned',
});

/** `GET /loans/history` `?sortBy=` values → Prisma field (the whitelist from §9). */
export const LOAN_SORTABLE_FIELDS = Object.freeze({
  borrowedAt: 'borrowedAt',
  dueAt: 'dueAt',
  returnedAt: 'returnedAt',
});

export const LOAN_DEFAULT_SORT_BY = 'borrowedAt';

/**
 * Sortable fields that may be `null`. They sort with nulls last in both directions, so open loans
 * (no `returnedAt`) never lead a page sorted by `returnedAt`.
 */
export const LOAN_NULLABLE_SORT_FIELDS = Object.freeze(['returnedAt']);

/** A fine in `GET /loans/fines`: the fine with its loan (and the loan's book). */
export const FINE_WITH_LOAN_SELECT = Object.freeze({
  ...FINE_PUBLIC_SELECT,
  loan: { select: LOAN_PUBLIC_SELECT },
});

/** `?status=` values of `GET /loans/fines`. Without it, both. */
export const FINE_STATUSES = Object.freeze({
  PAID: 'paid',
  UNPAID: 'unpaid',
});

/** `GET /loans/fines` `?sortBy=` values → Prisma field (the whitelist from §9). */
export const FINE_SORTABLE_FIELDS = Object.freeze({
  createdAt: 'createdAt',
  amount: 'amount',
  paidAt: 'paidAt',
});

export const FINE_DEFAULT_SORT_BY = 'createdAt';

/** Sortable fine fields that may be `null`: nulls last in both directions (unpaid fines). */
export const FINE_NULLABLE_SORT_FIELDS = Object.freeze(['paidAt']);

/** Mirrors the Prisma `enum ReservationStatus`: change both together. */
export const RESERVATION_STATUSES = Object.freeze({
  ACTIVE: 'active',
  COLLECTED: 'collected',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
});

/** Fields any API response may contain: the reservation with its book and the reserver. */
export const RESERVATION_PUBLIC_SELECT = Object.freeze({
  id: true,
  status: true,
  reservedAt: true,
  expiresAt: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  book: { select: BOOK_PUBLIC_SELECT },
  user: { select: { id: true, name: true, email: true } },
});

export const BORROW_MESSAGES = Object.freeze({
  BORROWED: 'Book borrowed successfully',
  MY_LOANS_LISTED: 'Loans fetched successfully',
  HISTORY_LISTED: 'Borrowing history fetched successfully',
  HISTORY_FORBIDDEN: "Only an admin can view another user's borrowing history",
  FINES_LISTED: 'Fines fetched successfully',
  FINES_FORBIDDEN: "Only an admin can view another user's fines",
  RETURNED: 'Book returned successfully',
  RENEWED: 'Loan renewed successfully',
  LOAN_NOT_FOUND: 'Loan not found',
  ALREADY_RETURNED: 'This book has already been returned',
  LOAN_OVERDUE: 'This book is overdue: return it instead of renewing',
  RENEWAL_LIMIT_REACHED: `A loan can be renewed at most ${LOAN_RULES.MAX_RENEWALS} times`,
  BOOK_NOT_FOUND: 'Book not found',
  BOOK_UNAVAILABLE: 'This book is lent out or reserved',
  ALREADY_BORROWED: 'You already have this book',
  LOAN_LIMIT_REACHED: `You can borrow or reserve at most ${LOAN_RULES.MAX_OPEN_LOANS} books at a time`,
  OVERDUE_LOANS: 'Return your overdue books before requesting another',
  UNPAID_FINES: 'Pay your outstanding fines before requesting another book',
  ACCOUNT_INACTIVE: 'This account is deactivated',
});
