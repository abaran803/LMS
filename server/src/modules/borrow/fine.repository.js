import BaseRepository from '#common/base/BaseRepository.js';

import { FINE_MODEL, FINE_PUBLIC_SELECT } from './borrow.constants.js';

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
}
