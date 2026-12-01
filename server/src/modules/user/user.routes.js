import { Router } from 'express';

import { ACCOUNT_TYPES } from '#common/constants/index.js';
import { authenticate, authorize, validate } from '#common/middlewares/index.js';

import { USER_ID_PATH, USER_ME_PATH } from './user.constants.js';
import {
  createUserBody,
  listUsersQuery,
  updateProfileBody,
  updateUserBody,
  userIdParams,
} from './user.validation.js';

/** @param {import('./user.controller.js').default} controller */
export default function createUserRouter(controller) {
  const router = Router();
  const adminOnly = authorize(ACCOUNT_TYPES.ADMIN);

  // Every /users route needs a signed-in user.
  router.use(authenticate);

  // `/me` before `/:id` (§10).
  router.get(USER_ME_PATH, controller.getMe);
  router.patch(USER_ME_PATH, validate({ body: updateProfileBody }), controller.updateMe);

  router.get('/', adminOnly, validate({ query: listUsersQuery }), controller.list);
  router.post('/', adminOnly, validate({ body: createUserBody }), controller.create);
  router.get(USER_ID_PATH, adminOnly, validate({ params: userIdParams }), controller.getById);
  router.patch(
    USER_ID_PATH,
    adminOnly,
    validate({ params: userIdParams, body: updateUserBody }),
    controller.update,
  );
  router.delete(USER_ID_PATH, adminOnly, validate({ params: userIdParams }), controller.delete);

  return router;
}
