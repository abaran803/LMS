import { SORT_ORDER } from '#common/constants/index.js';
import { buildPaginationMeta, getPaginationParams } from '#common/helpers/pagination.helper.js';
import ApiError from '#common/utils/ApiError.js';

import {
  BOOK_MESSAGES,
  BOOK_NULLABLE_SORT_FIELDS,
  BOOK_SORTABLE_FIELDS,
} from './book.constants.js';

/**
 * Book catalogue (§14.3). Each book is a single copy; `isAvailable` belongs to the borrow and
 * reservation flows, so catalogue writes never set it. Admin-only access is checked in the routes
 * (`authorize(ADMIN)`, like the `user` module), since books have no per-record ownership.
 */
export default class BookService {
  /** @param {{ bookRepository: import('./book.repository.js').default }} deps */
  constructor({ bookRepository }) {
    this.bookRepository = bookRepository;
  }

  /**
   * Paginated catalogue, open to every verified user. Deleted books are never listed.
   * @param {{ page: number, limit: number, sortBy: string, sortOrder: string, search?: string,
   *   genre?: string, isAvailable?: boolean }} query Validated `listBooksQuery`.
   * @returns {Promise<{ books: object[], meta: import('#common/helpers/pagination.helper.js').PaginationMeta }>}
   */
  async list({ page, limit, sortBy, sortOrder, search, genre, isAvailable }) {
    const pagination = getPaginationParams({ page, limit });
    const field = BOOK_SORTABLE_FIELDS[sortBy];
    const direction = BOOK_NULLABLE_SORT_FIELDS.includes(field)
      ? { sort: sortOrder, nulls: 'last' }
      : sortOrder;
    // `id` breaks ties so offset pages stay stable when the sort field has duplicates.
    const orderBy = [{ [field]: direction }, { id: SORT_ORDER.DESC }];

    const { rows, total } = await this.bookRepository.list({
      search,
      genre,
      isAvailable,
      limit: pagination.limit,
      offset: pagination.offset,
      orderBy,
    });

    return {
      books: rows,
      meta: buildPaginationMeta({ page: pagination.page, limit: pagination.limit, total }),
    };
  }

  /**
   * One book, open to every verified user.
   * @param {string} id
   * @returns {Promise<object>}
   * @throws {ApiError} 404 when there is no such book or it was deleted.
   */
  async getById(id) {
    const book = await this.bookRepository.findById(id);
    if (!book) throw ApiError.notFound(BOOK_MESSAGES.NOT_FOUND);
    return book;
  }

  /**
   * Adds a book. It starts available.
   * @param {{ title: string, author: string, isbn?: string | null } & Record<string, unknown>} data
   *   Validated `createBookBody`.
   * @returns {Promise<object>}
   * @throws {ApiError} 409 when another book has the ISBN.
   */
  async create(data) {
    if (data.isbn) await this.#assertIsbnAvailable(data.isbn);
    // A concurrent create with the same ISBN still hits the partial unique index → P2002 → 409.
    return this.bookRepository.create(data);
  }

  /**
   * Changes a book's catalogue fields. `isAvailable` is never among them (see the class doc).
   * @param {string} id
   * @param {{ isbn?: string | null } & Record<string, unknown>} data Validated `updateBookBody`.
   * @returns {Promise<object>}
   * @throws {ApiError} 404 when there is no such book or it was deleted, 409 when another book has
   *   the ISBN.
   */
  async update(id, data) {
    // Keeping the book's own ISBN is not a conflict. A race still hits the unique index → 409.
    if (data.isbn) await this.#assertIsbnAvailable(data.isbn, id);

    const book = await this.bookRepository.updateById(id, data);
    if (!book) throw ApiError.notFound(BOOK_MESSAGES.NOT_FOUND);
    return book;
  }

  /**
   * Soft delete: the book disappears from every read and its ISBN can be used again. A book that
   * is lent out or reserved stays, so no loan or reservation points at a deleted book.
   * @param {string} id
   * @returns {Promise<void>}
   * @throws {ApiError} 404 when there is no such book or it was deleted, 409 when it is lent out
   *   or reserved.
   */
  async delete(id) {
    if (await this.bookRepository.deleteAvailableById(id)) return;

    // Nothing deleted: tell "missing" apart from "unavailable".
    const book = await this.bookRepository.findById(id);
    if (!book) throw ApiError.notFound(BOOK_MESSAGES.NOT_FOUND);
    throw ApiError.conflict(BOOK_MESSAGES.NOT_AVAILABLE_FOR_DELETE);
  }

  async #assertIsbnAvailable(isbn, excludeId) {
    if (await this.bookRepository.isbnExists(isbn, { excludeId })) {
      throw ApiError.conflict(BOOK_MESSAGES.ISBN_TAKEN);
    }
  }
}
