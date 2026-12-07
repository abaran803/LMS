import BaseRepository from '#common/base/BaseRepository.js';

import { BOOK_MODEL, BOOK_PUBLIC_SELECT } from './book.constants.js';

/** @typedef {import('#src/generated/prisma/index.js').Prisma.TransactionClient} TransactionClient */

/**
 * Data access for `books`. Soft-deletable. ISBNs are stored normalized (no separators, a DB
 * CHECK enforces it), so lookups compare with `=` and use the partial unique index; callers pass
 * ISBNs already normalized by the joi `isbnField`.
 */
export default class BookRepository extends BaseRepository {
  constructor() {
    super(BOOK_MODEL, { softDelete: true, select: BOOK_PUBLIC_SELECT });
  }

  /**
   * Whether a non-deleted book has `isbn`.
   * @param {string} isbn Normalized.
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>}
   */
  isbnExists(isbn, tx) {
    return this.exists({ isbn }, tx);
  }
}
