import { Router } from 'express';

import { authenticate, validate } from '#common/middlewares/index.js';

import { reserveBookBody } from './reservation.validation.js';

/** @param {import('./reservation.controller.js').default} controller */
export default function createReservationRouter(controller) {
  const router = Router();

  // Every /reservations route needs a signed-in, verified user.
  router.use(authenticate);

  router.post('/', validate({ body: reserveBookBody }), controller.reserve);

  return router;
}
