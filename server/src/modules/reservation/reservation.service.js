import { AUTH_MESSAGES, ERROR_CODES } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';
import { LOAN_RULES } from '#modules/borrow/borrow.constants.js';

import { RESERVATION_MESSAGES, RESERVATION_RULES } from './reservation.constants.js';
import { toReservationResponse } from './reservation.mapper.js';

/**
 * Reservations (§14.3, rules in SETUP_REMAINING.md). Only an available book can be reserved, and
 * reserving makes it unavailable, so nobody but the reserver can borrow it (borrowing collects
 * it). Writes run in one transaction that first locks the user's `users` row, the same lock order
 * as borrowing, so a user's reservations and loans are serialized and can't both pass the 3-book
 * limit. The book is claimed with the same conditional update as borrowing; the
 * `reservations_book_active_key` index backs it up.
 */
export default class ReservationService {
  /**
   * @param {{
   *   reservationRepository: import('#modules/borrow/reservation.repository.js').default,
   *   loanRepository: import('#modules/borrow/loan.repository.js').default,
   *   fineRepository: import('#modules/borrow/fine.repository.js').default,
   *   userRepository: import('#modules/user/user.repository.js').default,
   *   bookRepository: import('#modules/book/book.repository.js').default,
   *   database: import('#database/index.js').Database,
   * }} deps
   */
  constructor({
    reservationRepository,
    loanRepository,
    fineRepository,
    userRepository,
    bookRepository,
    database,
  }) {
    this.reservationRepository = reservationRepository;
    this.loanRepository = loanRepository;
    this.fineRepository = fineRepository;
    this.userRepository = userRepository;
    this.bookRepository = bookRepository;
    this.database = database;
  }

  /**
   * Sets `bookId` aside for the user for `RESERVATION_RULES.HOLD_PERIOD_DAYS` days and marks the
   * book unavailable. Another user's expired reservation of the book is expired first (lazy
   * expiry), so the book can be claimed.
   * @param {string} userId The signed-in user (`req.user.id`).
   * @param {string} bookId
   * @returns {Promise<object>} The new reservation (`toReservationResponse`).
   * @throws {ApiError} 401 account gone, 403 inactive account, 404 no such book, 409 when the user
   *   already has or has reserved the book, has an overdue book, has unpaid fines or holds the
   *   maximum (loans and reservations together), or when the book is lent out or reserved.
   */
  async reserve(userId, bookId) {
    const now = new Date();

    return this.database.transaction(async (tx) => {
      const user = await this.userRepository.lockForUpdate(userId, tx);
      // The access token outlived the account (deleted after it was issued).
      if (!user)
        throw ApiError.unauthorized(AUTH_MESSAGES.TOKEN_INVALID, ERROR_CODES.TOKEN_INVALID);
      if (!user.isActive) throw ApiError.forbidden(RESERVATION_MESSAGES.ACCOUNT_INACTIVE);

      // Sequential on purpose: an interactive transaction runs on a single connection.
      const openLoans = await this.loanRepository.findOpenByUser(userId, tx);
      if (openLoans.some((loan) => loan.bookId === bookId)) {
        throw ApiError.conflict(RESERVATION_MESSAGES.ALREADY_BORROWED);
      }
      const reservations = await this.reservationRepository.findActiveByUser(userId, now, tx);
      if (reservations.some((reservation) => reservation.bookId === bookId)) {
        throw ApiError.conflict(RESERVATION_MESSAGES.ALREADY_RESERVED);
      }
      if (openLoans.some((loan) => loan.dueAt <= now)) {
        throw ApiError.conflict(RESERVATION_MESSAGES.OVERDUE_LOANS);
      }
      if (await this.fineRepository.hasUnpaid(userId, tx)) {
        throw ApiError.conflict(RESERVATION_MESSAGES.UNPAID_FINES);
      }
      if (openLoans.length + reservations.length >= LOAN_RULES.MAX_OPEN_LOANS) {
        throw ApiError.conflict(RESERVATION_MESSAGES.LIMIT_REACHED);
      }

      // Lazy expiry: a stale reservation of this book (the user's own included) frees it first.
      if (await this.reservationRepository.expireStaleForBook(bookId, now, tx)) {
        await this.bookRepository.markAvailable(bookId, tx);
      }
      if (!(await this.bookRepository.markUnavailableIfAvailable(bookId, tx))) {
        // Nothing claimed: tell "missing" apart from "unavailable".
        const book = await this.bookRepository.findById(bookId, tx);
        if (!book) throw ApiError.notFound(RESERVATION_MESSAGES.BOOK_NOT_FOUND);
        throw ApiError.conflict(RESERVATION_MESSAGES.BOOK_UNAVAILABLE);
      }

      const reservation = await this.reservationRepository.create(
        {
          userId,
          bookId,
          reservedAt: now,
          expiresAt: new Date(now.getTime() + RESERVATION_RULES.HOLD_PERIOD_MS),
        },
        tx,
      );
      return toReservationResponse(reservation);
    });
  }
}
