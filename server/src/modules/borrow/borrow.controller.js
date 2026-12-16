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

  /** @type {import('express').RequestHandler} */
  listMine = async (req, res) => {
    const loans = await this.borrowService.listMyOpenLoans(req.user.id);
    return ApiResponse.ok(res, loans, BORROW_MESSAGES.MY_LOANS_LISTED);
  };

  /** @type {import('express').RequestHandler} */
  listHistory = async (req, res) => {
    const { loans, meta } = await this.borrowService.listHistory(req.user, req.validated.query);
    return ApiResponse.ok(res, loans, BORROW_MESSAGES.HISTORY_LISTED, meta);
  };

  /** @type {import('express').RequestHandler} */
  listFines = async (req, res) => {
    const { fines, meta } = await this.borrowService.listFines(req.user, req.validated.query);
    return ApiResponse.ok(res, fines, BORROW_MESSAGES.FINES_LISTED, meta);
  };

  /** @type {import('express').RequestHandler} */
  returnLoan = async (req, res) => {
    const result = await this.borrowService.returnLoan(req.user, req.validated.params.id);
    return ApiResponse.ok(res, result, BORROW_MESSAGES.RETURNED);
  };

  /** @type {import('express').RequestHandler} */
  renew = async (req, res) => {
    const loan = await this.borrowService.renew(req.user, req.validated.params.id);
    return ApiResponse.ok(res, loan, BORROW_MESSAGES.RENEWED);
  };
}
