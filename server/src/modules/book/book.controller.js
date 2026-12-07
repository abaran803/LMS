import ApiResponse from '#common/utils/ApiResponse.js';

import { BOOK_MESSAGES } from './book.constants.js';

export default class BookController {
  /** @param {{ bookService: import('./book.service.js').default }} deps */
  constructor({ bookService }) {
    this.bookService = bookService;
  }

  /** @type {import('express').RequestHandler} */
  create = async (req, res) => {
    const book = await this.bookService.create(req.validated.body);
    return ApiResponse.created(res, book, BOOK_MESSAGES.CREATED);
  };
}
