import ApiResponse from '#common/utils/ApiResponse.js';

import { BOOK_MESSAGES } from './book.constants.js';

export default class BookController {
  /** @param {{ bookService: import('./book.service.js').default }} deps */
  constructor({ bookService }) {
    this.bookService = bookService;
  }

  /** @type {import('express').RequestHandler} */
  list = async (req, res) => {
    const { books, meta } = await this.bookService.list(req.validated.query);
    return ApiResponse.ok(res, books, BOOK_MESSAGES.LISTED, meta);
  };

  /** @type {import('express').RequestHandler} */
  create = async (req, res) => {
    const book = await this.bookService.create(req.validated.body);
    return ApiResponse.created(res, book, BOOK_MESSAGES.CREATED);
  };

  /** @type {import('express').RequestHandler} */
  getById = async (req, res) => {
    const book = await this.bookService.getById(req.validated.params.id);
    return ApiResponse.ok(res, book, BOOK_MESSAGES.FETCHED);
  };

  /** @type {import('express').RequestHandler} */
  update = async (req, res) => {
    const book = await this.bookService.update(req.validated.params.id, req.validated.body);
    return ApiResponse.ok(res, book, BOOK_MESSAGES.UPDATED);
  };

  /** @type {import('express').RequestHandler} */
  delete = async (req, res) => {
    await this.bookService.delete(req.validated.params.id);
    return ApiResponse.noContent(res);
  };
}
