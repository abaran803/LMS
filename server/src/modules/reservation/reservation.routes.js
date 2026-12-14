import { Router } from 'express';

import { authenticate, validate } from '#common/middlewares/index.js';

import { RESERVATION_CANCEL_PATH } from './reservation.constants.js';
import { reservationIdParams, reserveBookBody } from './reservation.validation.js';

/** @param {import('./reservation.controller.js').default} controller */
export default function createReservationRouter(controller) {
  const router = Router();

  // Every /reservations route needs a signed-in, verified user.
  router.use(authenticate);

  router.post('/', validate({ body: reserveBookBody }), controller.reserve);
  router.post(
    RESERVATION_CANCEL_PATH,
    validate({ params: reservationIdParams }),
    controller.cancel,
  );

  return router;
}
