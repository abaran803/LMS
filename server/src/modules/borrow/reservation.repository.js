import BaseRepository from '#common/base/BaseRepository.js';
import { SORT_ORDER } from '#common/constants/index.js';

import {
  RESERVATION_MODEL,
  RESERVATION_PUBLIC_SELECT,
  RESERVATION_STATUSES,
} from './borrow.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * Data access for `reservations`. Owned by the borrow module, with loans and fines, because both
 * borrowing and the `reservation` module read and change it. Not soft-deletable: rows are the
 * reservation history. Expiry is lazy: an `active` row past `expiresAt` counts as expired, and
 * `expireStaleForBook` marks it so. The partial unique index `reservations_book_active_key` allows
 * one active reservation per book.
 */
export default class ReservationRepository extends BaseRepository {
  constructor() {
    super(RESERVATION_MODEL, { select: RESERVATION_PUBLIC_SELECT });
  }

  /**
   * The user's active reservations that have not expired by `now`, only the fields the borrowing
   * rules need.
   * @param {string} userId
   * @param {Date} now
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ id: string, bookId: string }[]>}
   */
  findActiveByUser(userId, now, tx) {
    return this.model(tx).findMany({
      where: { userId, status: RESERVATION_STATUSES.ACTIVE, expiresAt: { gt: now } },
      select: { id: true, bookId: true },
    });
  }

  /**
   * The user's active reservations that have not expired by `now`, with their book and user
   * (`RESERVATION_PUBLIC_SELECT`), soonest `expiresAt` first (`id` breaks ties). At most
   * `LOAN_RULES.MAX_OPEN_LOANS` rows, so no pagination.
   * @param {string} userId
   * @param {Date} now
   * @param {TransactionClient} [tx]
   * @returns {Promise<object[]>}
   */
  listActiveByUser(userId, now, tx) {
    return this.model(tx).findMany({
      where: { userId, status: RESERVATION_STATUSES.ACTIVE, expiresAt: { gt: now } },
      select: this.select,
      orderBy: [{ expiresAt: SORT_ORDER.ASC }, { id: SORT_ORDER.ASC }],
    });
  }

  /**
   * Marks the book's active reservation `expired` if its `expiresAt` has passed by `now`, in one
   * query, so two concurrent requests can't both expire it (and both free the book).
   * @param {string} bookId
   * @param {Date} now Also stored as `closedAt`: when the expiry was noticed.
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `true` if a reservation was expired: the caller frees the book.
   */
  async expireStaleForBook(bookId, now, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { bookId, status: RESERVATION_STATUSES.ACTIVE, expiresAt: { lte: now } },
      data: { status: RESERVATION_STATUSES.EXPIRED, closedAt: now },
    });
    return count > 0;
  }

  /**
   * Marks the reservation `collected` (the reserver borrowed the book) only if it is still active
   * and not expired by `now`, in one query.
   * @param {string} id
   * @param {Date} now Stored as `closedAt`.
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if it is no longer active.
   */
  async markCollectedIfActive(id, now, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { id, status: RESERVATION_STATUSES.ACTIVE, expiresAt: { gt: now } },
      data: { status: RESERVATION_STATUSES.COLLECTED, closedAt: now },
    });
    return count > 0;
  }

  /**
   * Marks the reservation `cancelled` only if it is still active and not expired by `now`, in one
   * query, so two concurrent cancels can't both free the book.
   * @param {string} id
   * @param {Date} now Stored as `closedAt`.
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if it is no longer active, or has expired.
   */
  async markCancelledIfActive(id, now, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { id, status: RESERVATION_STATUSES.ACTIVE, expiresAt: { gt: now } },
      data: { status: RESERVATION_STATUSES.CANCELLED, closedAt: now },
    });
    return count > 0;
  }
}
