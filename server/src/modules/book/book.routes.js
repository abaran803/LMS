import { Router } from 'express';

import { ACCOUNT_TYPES } from '#common/constants/index.js';
import { authenticate, authorize, validate } from '#common/middlewares/index.js';

import { BOOK_ID_PATH } from './book.constants.js';
import { bookIdParams, createBookBody, listBooksQuery, updateBookBody } from './book.validation.js';

/** @param {import('./book.controller.js').default} controller */
export default function createBookRouter(controller) {
  const router = Router();
  const adminOnly = authorize(ACCOUNT_TYPES.ADMIN);

  // Every /books route needs a signed-in, verified user.
  router.use(authenticate);

  router.get('/', validate({ query: listBooksQuery }), controller.list);
  router.post('/', adminOnly, validate({ body: createBookBody }), controller.create);
  router.get(BOOK_ID_PATH, validate({ params: bookIdParams }), controller.getById);
  router.patch(
    BOOK_ID_PATH,
    adminOnly,
    validate({ params: bookIdParams, body: updateBookBody }),
    controller.update,
  );
  router.delete(BOOK_ID_PATH, adminOnly, validate({ params: bookIdParams }), controller.delete);

  return router;
}
