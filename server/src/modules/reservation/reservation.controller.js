import ApiResponse from '#common/utils/ApiResponse.js';

import { RESERVATION_MESSAGES } from './reservation.constants.js';

export default class ReservationController {
  /** @param {{ reservationService: import('./reservation.service.js').default }} deps */
  constructor({ reservationService }) {
    this.reservationService = reservationService;
  }

  /** @type {import('express').RequestHandler} */
  reserve = async (req, res) => {
    const reservation = await this.reservationService.reserve(
      req.user.id,
      req.validated.body.bookId,
    );
    return ApiResponse.created(res, reservation, RESERVATION_MESSAGES.RESERVED);
  };

  /** @type {import('express').RequestHandler} */
  listMine = async (req, res) => {
    const reservations = await this.reservationService.listMyActiveReservations(req.user.id);
    return ApiResponse.ok(res, reservations, RESERVATION_MESSAGES.MY_RESERVATIONS_LISTED);
  };

  /** @type {import('express').RequestHandler} */
  cancel = async (req, res) => {
    const reservation = await this.reservationService.cancel(req.user, req.validated.params.id);
    return ApiResponse.ok(res, reservation, RESERVATION_MESSAGES.CANCELLED);
  };
}
