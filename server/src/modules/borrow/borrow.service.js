import { ACCOUNT_TYPES, AUTH_MESSAGES, ERROR_CODES, SORT_ORDER } from '#common/constants/index.js';
import { buildPaginationMeta, getPaginationParams } from '#common/helpers/pagination.helper.js';
import ApiError from '#common/utils/ApiError.js';

import {
  BORROW_MESSAGES,
  DAY_MS,
  FINE_NULLABLE_SORT_FIELDS,
  FINE_SORTABLE_FIELDS,
  LOAN_NULLABLE_SORT_FIELDS,
  LOAN_RULES,
  LOAN_SORTABLE_FIELDS,
} from './borrow.constants.js';

/**
 * The fine for a book returned at `returnedAt`: `LOAN_RULES.FINE_PER_DAY` for every day, or part
 * of a day, past `dueAt`. `0` when returned on time.
 * @param {Date} dueAt
 * @param {Date} returnedAt
 * @returns {number} Rupees.
 */
const calculateFine = (dueAt, returnedAt) => {
  const lateMs = returnedAt.getTime() - dueAt.getTime();
  if (lateMs <= 0) return 0;
  return Math.ceil(lateMs / DAY_MS) * LOAN_RULES.FINE_PER_DAY;
};

/**
 * Prisma `orderBy` for a list sorted by `field`. Fields in `nullableFields` sort with nulls last
 * in both directions; `id` breaks ties so offset pages stay stable when `field` has duplicates.
 * @param {string} field Prisma field, from a `*_SORTABLE_FIELDS` whitelist.
 * @param {string} sortOrder From `SORT_ORDER`.
 * @param {readonly string[]} nullableFields
 * @returns {Record<string, unknown>[]}
 */
const buildOrderBy = (field, sortOrder, nullableFields) => {
  const direction = nullableFields.includes(field) ? { sort: sortOrder, nulls: 'last' } : sortOrder;
  return [{ [field]: direction }, { id: SORT_ORDER.DESC }];
};

/**
 * Lets `actor` read `userId`'s records: their own, or anyone's for an admin.
 * @param {{ id: string, accountType: string }} actor
 * @param {string} userId
 * @param {string} message The 403 message.
 * @throws {ApiError} 403 when a non-admin asks for another user's records.
 */
const assertCanView = (actor, userId, message) => {
  if (userId !== actor.id && actor.accountType !== ACCOUNT_TYPES.ADMIN) {
    throw ApiError.forbidden(message);
  }
};

/**
 * Borrowing (§14.3, rules in SETUP_REMAINING.md). Every write runs in one transaction that first
 * locks the borrower's `users` row, so two requests of the same user are serialized and can't both
 * pass the 3-book limit (returns, renewals and reservations lock the user's row too). The book is
 * claimed with a conditional update (`isAvailable` true → false), so two users can't borrow the
 * same copy; the `loans_book_open_key` index backs it up. A book reserved by the borrower is
 * collected instead (it is already unavailable, set aside for them).
 */
export default class BorrowService {
  /**
   * @param {{
   *   loanRepository: import('./loan.repository.js').default,
   *   fineRepository: import('./fine.repository.js').default,
   *   reservationRepository: import('./reservation.repository.js').default,
   *   userRepository: import('#modules/user/user.repository.js').default,
   *   bookRepository: import('#modules/book/book.repository.js').default,
   *   database: import('#database/index.js').Database,
   * }} deps
   */
  constructor({
    loanRepository,
    fineRepository,
    reservationRepository,
    userRepository,
    bookRepository,
    database,
  }) {
    this.loanRepository = loanRepository;
    this.fineRepository = fineRepository;
    this.reservationRepository = reservationRepository;
    this.userRepository = userRepository;
    this.bookRepository = bookRepository;
    this.database = database;
  }

  /**
   * Lends `bookId` to the user for `LOAN_RULES.LOAN_PERIOD_DAYS` days and marks the book
   * unavailable. When the user has an active reservation of the book, it is collected (marked
   * `collected`) and becomes the loan. Otherwise another user's expired reservation of the book is
   * expired first, so the book can be claimed.
   * @param {string} userId The signed-in user (`req.user.id`).
   * @param {string} bookId
   * @returns {Promise<object>} The new loan, with its book.
   * @throws {ApiError} 401 account gone, 403 inactive account, 404 no such book, 409 when the user
   *   already has the book, has an overdue book, has unpaid fines or holds the maximum (loans and
   *   reservations together), or when the book is lent out or reserved by someone else.
   */
  async borrow(userId, bookId) {
    const now = new Date();

    return this.database.transaction(async (tx) => {
      const user = await this.userRepository.lockForUpdate(userId, tx);
      // The access token outlived the account (deleted after it was issued).
      if (!user)
        throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
      if (!user.isActive) throw ApiError.forbidden(BORROW_MESSAGES.ACCOUNT_INACTIVE);

      // Sequential on purpose: an interactive transaction runs on a single connection.
      const openLoans = await this.loanRepository.findOpenByUser(userId, tx);
      if (openLoans.some((loan) => loan.bookId === bookId)) {
        throw ApiError.conflict(BORROW_MESSAGES.ALREADY_BORROWED);
      }
      if (openLoans.some((loan) => loan.dueAt <= now)) {
        throw ApiError.conflict(BORROW_MESSAGES.OVERDUE_LOANS);
      }
      if (await this.fineRepository.hasUnpaid(userId, tx)) {
        throw ApiError.conflict(BORROW_MESSAGES.UNPAID_FINES);
      }

      const reservations = await this.reservationRepository.findActiveByUser(userId, now, tx);
      const reservation = reservations.find((r) => r.bookId === bookId);
      // A collected reservation becomes the loan, so it isn't counted twice.
      const held = openLoans.length + reservations.length - (reservation ? 1 : 0);
      if (held >= LOAN_RULES.MAX_OPEN_LOANS) {
        throw ApiError.conflict(BORROW_MESSAGES.LOAN_LIMIT_REACHED);
      }

      if (reservation) {
        // The book is already unavailable, set aside for this user. The user row lock keeps the
        // reservation active since `findActiveByUser`; the check is kept as a safety net.
        if (!(await this.reservationRepository.markCollectedIfActive(reservation.id, now, tx))) {
          throw ApiError.conflict(BORROW_MESSAGES.BOOK_UNAVAILABLE);
        }
      } else {
        await this.#releaseExpiredReservation(bookId, now, tx);
        if (!(await this.bookRepository.markUnavailableIfAvailable(bookId, tx))) {
          // Nothing claimed: tell "missing" apart from "unavailable".
          const book = await this.bookRepository.findById(bookId, tx);
          if (!book) throw ApiError.notFound(BORROW_MESSAGES.BOOK_NOT_FOUND);
          throw ApiError.conflict(BORROW_MESSAGES.BOOK_UNAVAILABLE);
        }
      }

      return this.loanRepository.create(
        {
          userId,
          bookId,
          borrowedAt: now,
          dueAt: new Date(now.getTime() + LOAN_RULES.LOAN_PERIOD_MS),
        },
        tx,
      );
    });
  }

  /**
   * Lazy reservation expiry (no background job yet): if the book's active reservation has passed
   * its `expiresAt`, marks it `expired` and makes the book available again, so it can be claimed.
   * @param {string} bookId
   * @param {Date} now
   * @param {import('#src/generated/prisma/index.js').Prisma.TransactionClient} tx
   */
  async #releaseExpiredReservation(bookId, now, tx) {
    if (await this.reservationRepository.expireStaleForBook(bookId, now, tx)) {
      await this.bookRepository.markAvailable(bookId, tx);
    }
  }

  /**
   * The user's open (not returned) loans, each with its book, soonest due first.
   * @param {string} userId The signed-in user (`req.user.id`).
   * @returns {Promise<object[]>} At most `LOAN_RULES.MAX_OPEN_LOANS` loans; `[]` when none.
   */
  listMyOpenLoans(userId) {
    return this.loanRepository.listOpenByUser(userId);
  }

  /**
   * Borrowing history: one page of a user's loans, open and returned (or only one kind, with
   * `status`), each with its book and its fine (`null` when it cost none).
   * @param {{ id: string, accountType: string }} actor The signed-in user (`req.user`). Anyone
   *   sees their own history; an admin may pass `userId` to see anyone's.
   * @param {{ page: number, limit: number, sortBy: string, sortOrder: string, status?: string,
   *   userId?: string }} query Validated `loanHistoryQuery`.
   * @returns {Promise<{ loans: object[], meta: import('#common/helpers/pagination.helper.js').PaginationMeta }>}
   *   An unknown `userId` gives an empty page, not a 404.
   * @throws {ApiError} 403 when a non-admin asks for another user's history.
   */
  async listHistory(actor, { page, limit, sortBy, sortOrder, status, userId = actor.id }) {
    assertCanView(actor, userId, BORROW_MESSAGES.HISTORY_FORBIDDEN);

    const pagination = getPaginationParams({ page, limit });
    const orderBy = buildOrderBy(
      LOAN_SORTABLE_FIELDS[sortBy],
      sortOrder,
      LOAN_NULLABLE_SORT_FIELDS,
    );

    const { rows, total } = await this.loanRepository.listHistoryByUser({
      userId,
      status,
      limit: pagination.limit,
      offset: pagination.offset,
      orderBy,
    });

    return {
      loans: rows,
      meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
    };
  }

  /**
   * Fines: one page of a user's fines (paid, unpaid or both, with `status`), each with its loan
   * and the loan's book, plus a `summary` of what the user owes, whatever the page or filter:
   * the unpaid fines (`unpaidCount`, `unpaidTotal`) and an estimate for overdue loans not returned
   * yet (`accruing`: each loan with the fine it would cost if returned now, and `accruingTotal`).
   * Those are not charged until the book comes back, so they are not in `fines`.
   * @param {{ id: string, accountType: string }} actor The signed-in user (`req.user`). Anyone
   *   sees their own fines; an admin may pass `userId` to see anyone's.
   * @param {{ page: number, limit: number, sortBy: string, sortOrder: string, status?: string,
   *   userId?: string }} query Validated `fineListQuery`.
   * @returns {Promise<{ fines: object[], meta: object }>} `meta` is the pagination meta plus
   *   `summary`. Amounts are rupees as decimal strings. An unknown `userId` gives an empty page.
   * @throws {ApiError} 403 when a non-admin asks for another user's fines.
   */
  async listFines(actor, { page, limit, sortBy, sortOrder, status, userId = actor.id }) {
    assertCanView(actor, userId, BORROW_MESSAGES.FINES_FORBIDDEN);

    const now = new Date();
    const pagination = getPaginationParams({ page, limit });
    const orderBy = buildOrderBy(
      FINE_SORTABLE_FIELDS[sortBy],
      sortOrder,
      FINE_NULLABLE_SORT_FIELDS,
    );

    const [{ rows, total }, unpaid, openLoans] = await Promise.all([
      this.fineRepository.listByUser({
        userId,
        status,
        limit: pagination.limit,
        offset: pagination.offset,
        orderBy,
      }),
      this.fineRepository.sumUnpaid(userId),
      this.loanRepository.listOpenByUser(userId),
    ]);

    const accruing = openLoans
      .map((loan) => ({ loan, amount: calculateFine(loan.dueAt, now) }))
      .filter(({ amount }) => amount > 0);
    const accruingTotal = accruing.reduce((sum, { amount }) => sum + amount, 0);

    return {
      fines: rows,
      meta: {
        ...buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
        summary: {
          unpaidCount: unpaid.count,
          unpaidTotal: unpaid.total,
          accruingTotal: String(accruingTotal),
          accruing: accruing.map(({ loan, amount }) => ({ loan, amount: String(amount) })),
        },
      },
    };
  }

  /**
   * Returns a borrowed book: closes the loan, makes the book available again and, when it comes
   * back after `dueAt`, charges a fine (`calculateFine`) in the same transaction.
   * @param {{ id: string, accountType: string }} actor The signed-in user (`req.user`). The
   *   borrower returns their own loan; an admin may return anyone's.
   * @param {string} loanId
   * @returns {Promise<{ loan: object, fine: object | null }>} The closed loan, and the fine it
   *   cost (`null` when returned on time).
   * @throws {ApiError} 404 no such loan (or someone else's, for a non-admin), 409 already returned.
   */
  async returnLoan(actor, loanId) {
    const now = new Date();

    return this.database.transaction(async (tx) => {
      const found = await this.loanRepository.findById(loanId, tx);
      // Someone else's loan is "not found" for a non-admin, so loan ids can't be probed.
      if (!found || (found.userId !== actor.id && actor.accountType !== ACCOUNT_TYPES.ADMIN)) {
        throw ApiError.notFound(BORROW_MESSAGES.LOAN_NOT_FOUND);
      }

      // Lock order: the borrower's user row first (as `borrow` does), so this return and the
      // borrower's other loan writes are serialized. Its result is not checked: a deactivated or
      // deleted borrower's book can still be handed back.
      await this.userRepository.lockForUpdate(found.userId, tx);

      if (!(await this.loanRepository.markReturnedIfOpen(loanId, now, tx))) {
        throw ApiError.conflict(BORROW_MESSAGES.ALREADY_RETURNED);
      }
      // A book is never deleted while lent out (`deleteAvailableById`), so this always matches.
      await this.bookRepository.markAvailable(found.bookId, tx);

      // Re-read after the lock: a renewal may have moved `dueAt` before it was taken.
      const loan = await this.loanRepository.findById(loanId, tx);
      const amount = calculateFine(loan.dueAt, now);
      const fine =
        amount > 0
          ? await this.fineRepository.create({ userId: loan.userId, loanId, amount }, tx)
          : null;

      return { loan, fine };
    });
  }

  /**
   * Renews an open loan: moves `dueAt` forward by `LOAN_RULES.LOAN_PERIOD_DAYS` (from the current
   * due date, not from now) and counts the renewal. Only before the due date, and at most
   * `LOAN_RULES.MAX_RENEWALS` times. An overdue book must be returned (and fined) instead, so a
   * renewal can't wipe out a fine.
   * @param {{ id: string, accountType: string }} actor The signed-in user (`req.user`). The
   *   borrower renews their own loan; an admin may renew anyone's.
   * @param {string} loanId
   * @returns {Promise<object>} The renewed loan, with its book.
   * @throws {ApiError} 401 own account gone, 403 borrower's account deactivated (or deleted, when
   *   an admin renews), 404 no such loan (or someone else's, for a non-admin), 409 already
   *   returned, overdue or renewed the maximum number of times.
   */
  async renew(actor, loanId) {
    const now = new Date();

    return this.database.transaction(async (tx) => {
      const found = await this.loanRepository.findById(loanId, tx);
      // Someone else's loan is "not found" for a non-admin, so loan ids can't be probed.
      if (!found || (found.userId !== actor.id && actor.accountType !== ACCOUNT_TYPES.ADMIN)) {
        throw ApiError.notFound(BORROW_MESSAGES.LOAN_NOT_FOUND);
      }

      // Lock order: the borrower's user row first (as `borrow` and `returnLoan` do), so this
      // renewal and the borrower's return of the same loan can't interleave.
      const borrower = await this.userRepository.lockForUpdate(found.userId, tx);
      if (!borrower) {
        // The access token outlived the account (deleted after it was issued).
        if (found.userId === actor.id) {
          throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
        }
        throw ApiError.forbidden(BORROW_MESSAGES.ACCOUNT_INACTIVE);
      }
      if (!borrower.isActive) throw ApiError.forbidden(BORROW_MESSAGES.ACCOUNT_INACTIVE);

      // Re-read after the lock: a return or another renewal may have committed before it was taken.
      const loan = await this.loanRepository.findById(loanId, tx);
      if (loan.returnedAt) throw ApiError.conflict(BORROW_MESSAGES.ALREADY_RETURNED);
      if (loan.dueAt <= now) throw ApiError.conflict(BORROW_MESSAGES.LOAN_OVERDUE);
      if (loan.renewalCount >= LOAN_RULES.MAX_RENEWALS) {
        throw ApiError.conflict(BORROW_MESSAGES.RENEWAL_LIMIT_REACHED);
      }

      return this.loanRepository.updateById(
        loanId,
        {
          dueAt: new Date(loan.dueAt.getTime() + LOAN_RULES.LOAN_PERIOD_MS),
          renewalCount: { increment: 1 },
        },
        tx,
      );
    });
  }
}
