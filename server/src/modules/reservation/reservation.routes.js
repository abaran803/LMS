import { Router } from 'express';

import { authenticate, validate } from '#common/middlewares/index.js';

import { RESERVATION_CANCEL_PATH, RESERVATION_ME_PATH } from './reservation.constants.js';
import { reservationIdParams, reserveBookBody } from './reservation.validation.js';

/** @param {import('./reservation.controller.js').default} controller */
export default function createReservationRouter(controller) {
  const router = Router();

  // Every /reservations route needs a signed-in, verified user.
  router.use(authenticate);

  // `/me` before `/:id` routes (§10).
  router.get(RESERVATION_ME_PATH, controller.listMine);
  router.post('/', validate({ body: reserveBookBody }), controller.reserve);
  router.post(
    RESERVATION_CANCEL_PATH,
    validate({ params: reservationIdParams }),
    controller.cancel,
  );

  return router;
}
