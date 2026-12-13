import BaseRepository from '#common/base/BaseRepository.js';

import { BOOK_MODEL, BOOK_PUBLIC_SELECT, ISBN_SEPARATORS } from './book.constants.js';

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
   * @param {{ excludeId?: string }} [options] Ignore this book (the one being updated).
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>}
   */
  isbnExists(isbn, { excludeId } = {}, tx) {
    return this.exists(excludeId ? { isbn, id: { not: excludeId } } : { isbn }, tx);
  }

  /**
   * Soft-deletes the book only if it is available (not lent out or reserved), in one query, so a
   * concurrent borrow or reservation cannot slip in between the check and the delete.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if there is no such (non-deleted) book or it is unavailable.
   */
  async deleteAvailableById(id, tx) {
    const { count } = await this.model(tx).updateMany({
      where: this.scope({ id, isAvailable: true }),
      data: { deletedAt: new Date() },
    });
    return count > 0;
  }

  /**
   * Marks the book unavailable only if it is available now (and not deleted), in one query, so
   * two concurrent borrows or reservations can't both take the single copy. Used by the borrow
   * module.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if there is no such (non-deleted) book or it is unavailable.
   */
  async markUnavailableIfAvailable(id, tx) {
    const { count } = await this.model(tx).updateMany({
      where: this.scope({ id, isAvailable: true }),
      data: { isAvailable: false },
    });
    return count > 0;
  }

  /**
   * Marks the book available again (a returned loan). Used by the borrow module.
   * @param {string} id
   * @param {TransactionClient} [tx]
   * @returns {Promise<boolean>} `false` if there is no such (non-deleted) book.
   */
  async markAvailable(id, tx) {
    const { count } = await this.model(tx).updateMany({
      where: this.scope({ id }),
      data: { isAvailable: true },
    });
    return count > 0;
  }

  /**
   * One page of books with optional filters. `orderBy` must come from `BOOK_SORTABLE_FIELDS`.
   * @param {object} params
   * @param {string} [params.search] Case-insensitive match on title or author, or part of the
   *   ISBN (the term is normalized like a stored ISBN first, so `978-0-13` matches).
   * @param {string} [params.genre] Case-insensitive exact match.
   * @param {boolean} [params.isAvailable]
   * @param {number} params.limit
   * @param {number} params.offset
   * @param {Record<string, unknown>[]} params.orderBy
   * @param {TransactionClient} [tx]
   * @returns {Promise<{ rows: object[], total: number }>}
   */
  list({ search, genre, isAvailable, limit, offset, orderBy }, tx) {
    const where = {};
    if (isAvailable !== undefined) where.isAvailable = isAvailable;
    if (genre) where.genre = { equals: genre, mode: 'insensitive' };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
      ];
      const isbnTerm = search.replace(ISBN_SEPARATORS, '').toUpperCase();
      if (isbnTerm) where.OR.push({ isbn: { contains: isbnTerm } });
    }

    return this.findAndCount({ where, limit, offset, orderBy }, tx);
  }
}
