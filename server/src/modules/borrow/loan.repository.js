import BaseRepository from '#common/base/BaseRepository.js';
import { SORT_ORDER } from '#common/constants/index.js';

import {
  LOAN_HISTORY_SELECT,
  LOAN_HISTORY_STATUSES,
  LOAN_MODEL,
  LOAN_PUBLIC_SELECT,
} from './borrow.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * Data access for `loans`. Not soft-deletable: rows are the borrowing history. A loan is open while
 * `returnedAt` is `null`; the partial unique index `loans_book_open_key` allows one open loan per
 * book.
 */
export default class LoanRepository extends BaseRepository {
  constructor() {
    super(LOAN_MODEL, { select: LOAN_PUBLIC_SELECT });
  }

  /**
   * The user's open loans, only the fields the borrowing rules need.
   * @param {string} userId
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ bookId: string, dueAt: Date }[]>}
   */
  findOpenByUser(userId, tx) {
    return this.model(tx).findMany({
      where: { userId, returnedAt: null },
      select: { bookId: true, dueAt: true },
    });
  }

  /**
   * The user's open loans with their book (`LOAN_PUBLIC_SELECT`), soonest due first (`id` breaks
   * ties). At most `LOAN_RULES.MAX_OPEN_LOANS` rows, so no pagination.
   * @param {string} userId
   * @param {TransactionClient} [tx]
   * @returns {Promise<object[]>}
   */
  listOpenByUser(userId, tx) {
    return this.model(tx).findMany({
      where: { userId, returnedAt: null },
      select: this.select,
      orderBy: [{ dueAt: SORT_ORDER.ASC }, { id: SORT_ORDER.ASC }],
    });
  }

  /**
   * One page of the user's loans (open, returned or both), each with its book and its fine
   * (`LOAN_HISTORY_SELECT`), plus the total matching count.
   * @param {{ userId: string, status?: string, limit: number, offset: number,
   *   orderBy: Record<string, unknown>[] }} params `status` from `LOAN_HISTORY_STATUSES`;
   *   `orderBy` built from `LOAN_SORTABLE_FIELDS`.
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ rows: object[], total: number }>}
   */
  async listHistoryByUser({ userId, status, limit, offset, orderBy }, tx) {
    const where = { userId };
    if (status === LOAN_HISTORY_STATUSES.OPEN) where.returnedAt = null;
    if (status === LOAN_HISTORY_STATUSES.RETURNED) where.returnedAt = { not: null };

    const model = this.model(tx);
    // `findAndCount` always uses `LOAN_PUBLIC_SELECT`; history entries also carry the fine.
    const [rows, total] = await Promise.all([
      model.findMany({
        where,
        select: LOAN_HISTORY_SELECT,
        orderBy: /** @type {any} */ (orderBy),
        take: limit,
        skip: offset,
      }),
      model.count({ where }),
    ]);

    return { rows, total };
  }

  /**
   * Closes the loan only if it is still open, in one query, so two concurrent returns can't both
   * succeed (and charge two fines).
   * @param {string} id
   * @param {Date} returnedAt
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if there is no such loan or it was already returned.
   */
  async markReturnedIfOpen(id, returnedAt, tx) {
    const { count } = await this.model(tx).updateMany({
      where: { id, returnedAt: null },
      data: { returnedAt },
    });
    return count > 0;
  }
}
