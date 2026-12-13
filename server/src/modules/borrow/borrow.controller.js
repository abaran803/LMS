import ApiResponse from '#common/utils/ApiResponse.js';

import { BORROW_MESSAGES } from './borrow.constants.js';

export default class BorrowController {
  /** @param {{ borrowService: import('./borrow.service.js').default }} deps */
  constructor({ borrowService }) {
    this.borrowService = borrowService;
  }

  /** @type {import('express').RequestHandler} */
  borrow = async (req, res) => {
    const loan = await this.borrowService.borrow(req.user.id, req.validated.body.bookId);
    return ApiResponse.created(res, loan, BORROW_MESSAGES.BORROWED);
  };
}
