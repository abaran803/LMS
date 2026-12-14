import { ACCOUNT_TYPES, AUTH_MESSAGES, ERROR_CODES } from '#common/constants/index.js';
import ApiError from '#common/utils/ApiError.js';
import { LOAN_RULES, RESERVATION_STATUSES } from '#modules/borrow/borrow.constants.js';

import { RESERVATION_MESSAGES, RESERVATION_RULES } from './reservation.constants.js';
import { toReservationResponse } from './reservation.mapper.js';

/** The 409 message for cancelling a reservation that is no longer active, by its status. */
const CLOSED_STATUS_MESSAGES = Object.freeze({
  [RESERVATION_STATUSES.CANCELLED]: RESERVATION_MESSAGES.ALREADY_CANCELLED,
  [RESERVATION_STATUSES.COLLECTED]: RESERVATION_MESSAGES.ALREADY_COLLECTED,
  [RESERVATION_STATUSES.EXPIRED]: RESERVATION_MESSAGES.RESERVATION_EXPIRED,
});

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

  /**
   * The user's active reservations, each with its book, soonest to expire first. One past
   * `expiresAt` but still `active` (expiry is lazy) is left out: it no longer holds the book.
   * @param {string} userId The signed-in user (`req.user.id`).
   * @returns {Promise<object[]>} At most `LOAN_RULES.MAX_OPEN_LOANS` reservations
   *   (`toReservationResponse`); `[]` when none.
   */
  async listMyActiveReservations(userId) {
    const reservations = await this.reservationRepository.listActiveByUser(userId, new Date());
    return reservations.map(toReservationResponse);
  }

  /**
   * Cancels an active reservation and makes its book available again. A reservation past
   * `expiresAt` that is still `active` (expiry is lazy) is marked `expired` instead, its book is
   * freed all the same, and the cancel is refused: it had already lapsed.
   * @param {{ id: string, accountType: string }} actor The signed-in user (`req.user`). The
   *   reserver cancels their own reservation; an admin may cancel anyone's.
   * @param {string} reservationId
   * @returns {Promise<object>} The cancelled reservation (`toReservationResponse`).
   * @throws {ApiError} 404 no such reservation (or someone else's, for a non-admin), 409 already
   *   cancelled, collected or expired.
   */
  async cancel(actor, reservationId) {
    const now = new Date();

    const result = await this.database.transaction(async (tx) => {
      const found = await this.reservationRepository.findById(reservationId, tx);
      // Someone else's reservation is "not found" for a non-admin, so ids can't be probed.
      if (!found || (found.user.id !== actor.id && actor.accountType !== ACCOUNT_TYPES.ADMIN)) {
        throw ApiError.notFound(RESERVATION_MESSAGES.RESERVATION_NOT_FOUND);
      }

      // Lock order: the reserver's user row first (as reserving and borrowing do), so this cancel
      // can't interleave with the reserver borrowing (collecting) the same book. Its result is not
      // checked: a deactivated or deleted user's reservation can still be cancelled.
      await this.userRepository.lockForUpdate(found.user.id, tx);

      if (await this.reservationRepository.markCancelledIfActive(reservationId, now, tx)) {
        // The book stays unavailable only while reserved, and is never deleted meanwhile.
        await this.bookRepository.markAvailable(found.book.id, tx);
        return { reservation: await this.reservationRepository.findById(reservationId, tx) };
      }

      // Re-read after the lock: a collect or another cancel may have committed before it was taken.
      const { status } = await this.reservationRepository.findById(reservationId, tx);
      if (status !== RESERVATION_STATUSES.ACTIVE) {
        throw ApiError.conflict(CLOSED_STATUS_MESSAGES[status]);
      }
      // Still `active` but past `expiresAt`: lazy expiry. Commit it, then refuse (below), since
      // throwing here would roll the expiry back.
      if (await this.reservationRepository.expireStaleForBook(found.book.id, now, tx)) {
        await this.bookRepository.markAvailable(found.book.id, tx);
      }
      return { expired: true };
    });

    if (result.expired) throw ApiError.conflict(RESERVATION_MESSAGES.RESERVATION_EXPIRED);
    return toReservationResponse(result.reservation);
  }
}
