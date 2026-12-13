import { AUTH_MESSAGES, ERROR_CODES } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';

import { BORROW_MESSAGES, LOAN_RULES } from './borrow.constants.js';

/**
 * Borrowing (§14.3, rules in SETUP_REMAINING.md). Every write runs in one transaction that first
 * locks the borrower's `users` row, so two requests of the same user are serialized and can't both
 * pass the 3-book limit. The book is claimed with a conditional update (`isAvailable` true →
 * false), so two users can't borrow the same copy; the `loans_book_open_key` index backs it up.
 */
export default class BorrowService {
  /**
   * @param {{
   *   loanRepository: import('./loan.repository.js').default,
   *   fineRepository: import('./fine.repository.js').default,
   *   userRepository: import('#modules/user/user.repository.js').default,
   *   bookRepository: import('#modules/book/book.repository.js').default,
   *   database: import('#database/index.js').Database,
   * }} deps
   */
  constructor({ loanRepository, fineRepository, userRepository, bookRepository, database }) {
    this.loanRepository = loanRepository;
    this.fineRepository = fineRepository;
    this.userRepository = userRepository;
    this.bookRepository = bookRepository;
    this.database = database;
  }

  /**
   * Lends `bookId` to the user for `LOAN_RULES.LOAN_PERIOD_DAYS` days and marks the book
   * unavailable.
   * @param {string} userId The signed-in user (`req.user.id`).
   * @param {string} bookId
   * @returns {Promise<object>} The new loan, with its book.
   * @throws {ApiError} 401 account gone, 403 inactive account, 404 no such book, 409 when the user
   *   already has the book, has an overdue book, has unpaid fines or holds the maximum, or when
   *   the book is lent out or reserved.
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
      if (openLoans.length >= LOAN_RULES.MAX_OPEN_LOANS) {
        throw ApiError.conflict(BORROW_MESSAGES.LOAN_LIMIT_REACHED);
      }

      if (!(await this.bookRepository.markUnavailableIfAvailable(bookId, tx))) {
        // Nothing claimed: tell "missing" apart from "unavailable".
        const book = await this.bookRepository.findById(bookId, tx);
        if (!book) throw ApiError.notFound(BORROW_MESSAGES.BOOK_NOT_FOUND);
        throw ApiError.conflict(BORROW_MESSAGES.BOOK_UNAVAILABLE);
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
}
