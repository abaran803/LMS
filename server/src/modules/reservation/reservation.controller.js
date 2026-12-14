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
}
