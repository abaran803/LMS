import sharedDatabase from '#database/index.js';

import ReservationController from './reservation.controller.js';
import reservationDocs from './reservation.docs.js';
import { RESERVATION_PATH } from './reservation.constants.js';
import createReservationRouter from './reservation.routes.js';
import ReservationService from './reservation.service.js';
import BorrowingPolicy from '#modules/borrow/borrowing.policy.js';

/**
 * Reserving books (§14.3), mounted under `API_PREFIX`. The reservations table belongs to the
 * borrow module (`borrowModule.reservationRepository`), because borrowing collects reservations;
 * this module only adds the `/reservations` routes. `repository` is that same instance.
 */
export default class ReservationModule {
  path = RESERVATION_PATH;

  /**
   * @param {{
   *   userModule: import('#modules/user/user.module.js').default,
   *   bookModule: import('#modules/book/book.module.js').default,
   *   borrowModule: import('#modules/borrow/borrow.module.js').default,
   *   database?: import('#database/index.js').Database,
   * }} deps
   */
  constructor({ userModule, bookModule, borrowModule, database = sharedDatabase }) {
    this.repository = borrowModule.reservationRepository;
    this.borrowPolicy = new BorrowingPolicy();
    this.service = new ReservationService({
      reservationRepository: this.repository,
      loanRepository: borrowModule.repository,
      fineRepository: borrowModule.fineRepository,
      userRepository: userModule.repository,
      bookRepository: bookModule.repository,
      borrowPolicy: this.borrowPolicy,
      database,
    });
    this.controller = new ReservationController({ reservationService: this.service });
    this.router = createReservationRouter(this.controller);
    this.docs = reservationDocs;
  }
}
