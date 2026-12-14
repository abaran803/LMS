import BaseRepository from '#common/base/BaseRepository.js';
import { SORT_ORDER } from '#common/constants/index.js';

import { LOAN_MODEL, LOAN_PUBLIC_SELECT } from './borrow.constants.js';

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
