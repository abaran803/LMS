import { Router } from 'express';

import { authenticate, validate } from '#common/middlewares/index.js';

import {
  BORROW_FINES_PATH,
  BORROW_HISTORY_PATH,
  BORROW_ME_PATH,
  BORROW_RENEW_PATH,
  BORROW_RETURN_PATH,
} from './borrow.constants.js';
import {
  borrowBookBody,
  fineListQuery,
  loanHistoryQuery,
  loanIdParams,
} from './borrow.validation.js';

/** @param {import('./borrow.controller.js').default} controller */
export default function createBorrowRouter(controller) {
  const router = Router();

  // Every /loans route needs a signed-in, verified user.
  router.use(authenticate);

  // `/me`, `/history` and `/fines` before `/:id` routes (§10).
  router.get(BORROW_ME_PATH, controller.listMine);
  router.get(BORROW_HISTORY_PATH, validate({ query: loanHistoryQuery }), controller.listHistory);
  router.get(BORROW_FINES_PATH, validate({ query: fineListQuery }), controller.listFines);
  router.post('/', validate({ body: borrowBookBody }), controller.borrow);
  router.post(BORROW_RETURN_PATH, validate({ params: loanIdParams }), controller.returnLoan);
  router.post(BORROW_RENEW_PATH, validate({ params: loanIdParams }), controller.renew);

  return router;
}
