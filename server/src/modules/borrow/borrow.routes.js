import { Router } from 'express';

import { authenticate, validate } from '#common/middlewares/index.js';

import { borrowBookBody } from './borrow.validation.js';

/** @param {import('./borrow.controller.js').default} controller */
export default function createBorrowRouter(controller) {
  const router = Router();

  // Every /loans route needs a signed-in, verified user.
  router.use(authenticate);

  router.post('/', validate({ body: borrowBookBody }), controller.borrow);

  return router;
}
