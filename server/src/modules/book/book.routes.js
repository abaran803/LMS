import { Router } from 'express';

import { ACCOUNT_TYPES } from '#common/constants/index.js';
import { authenticate, authorize, validate } from '#common/middlewares/index.js';

import { createBookBody, listBooksQuery } from './book.validation.js';

/** @param {import('./book.controller.js').default} controller */
export default function createBookRouter(controller) {
  const router = Router();
  const adminOnly = authorize(ACCOUNT_TYPES.ADMIN);

  // Every /books route needs a signed-in, verified user.
  router.use(authenticate);

  router.get('/', validate({ query: listBooksQuery }), controller.list);
  router.post('/', adminOnly, validate({ body: createBookBody }), controller.create);

  return router;
}
