import ApiError from '#common/utils/ApiError.js';

import { BOOK_MESSAGES } from './book.constants.js';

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

  async #assertIsbnAvailable(isbn) {
    if (await this.bookRepository.isbnExists(isbn)) {
      throw ApiError.conflict(BOOK_MESSAGES.ISBN_TAKEN);
    }
  }
}
