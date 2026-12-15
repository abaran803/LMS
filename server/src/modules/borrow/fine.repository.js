import BaseRepository from '#common/base/BaseRepository.js';

import {
  FINE_MODEL,
  FINE_PUBLIC_SELECT,
  FINE_STATUSES,
  FINE_WITH_LOAN_SELECT,
} from './borrow.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/** Data access for `fines`. Not soft-deletable: paying sets `paidAt`. */
export default class FineRepository extends BaseRepository {
  constructor() {
    super(FINE_MODEL, { select: FINE_PUBLIC_SELECT });
  }

  /**
   * Whether the user has at least one fine not paid yet.
   * @param {string} userId
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>}
   */
  hasUnpaid(userId, tx) {
    return this.exists({ userId, paidAt: null }, tx);
  }

  /**
   * One page of the user's fines (paid, unpaid or both), each with its loan and the loan's book
   * (`FINE_WITH_LOAN_SELECT`), plus the total matching count.
   * @param {{ userId: string, status?: string, limit: number, offset: number,
   *   orderBy: Record<string, unknown>[] }} params `status` from `FINE_STATUSES`; `orderBy` built
   *   from `FINE_SORTABLE_FIELDS`.
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ rows: object[], total: number }>}
   */
  async listByUser({ userId, status, limit, offset, orderBy }, tx) {
    const where = { userId };
    if (status === FINE_STATUSES.PAID) where.paidAt = { not: null };
    if (status === FINE_STATUSES.UNPAID) where.paidAt = null;

    const model = this.model(tx);
    // `findAndCount` always uses `FINE_PUBLIC_SELECT`; listed fines also carry their loan.
    const [rows, total] = await Promise.all([
      model.findMany({
        where,
        select: FINE_WITH_LOAN_SELECT,
        orderBy: /** @type {any} */ (orderBy),
        take: limit,
        skip: offset,
      }),
      model.count({ where }),
    ]);

    return { rows, total };
  }

  /**
   * How many fines the user has not paid yet, and their sum.
   * @param {string} userId
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ count: number, total: string }>} `total` in rupees, as a decimal string
   *   (exact, like `amount`); `'0'` when none.
   */
  async sumUnpaid(userId, tx) {
    const { _count, _sum } = await this.model(tx).aggregate({
      where: { userId, paidAt: null },
      _count: { _all: true },
      _sum: { amount: true },
    });
    return { count: _count._all, total: _sum.amount?.toString() ?? '0' };
  }
}
