import sharedDatabase from '#database/index.js';

import BorrowController from './borrow.controller.js';
import borrowDocs from './borrow.docs.js';
import { BORROW_PATH } from './borrow.constants.js';
import createBorrowRouter from './borrow.routes.js';
import BorrowService from './borrow.service.js';
import FineRepository from './fine.repository.js';
import LoanRepository from './loan.repository.js';
import ReservationRepository from './reservation.repository.js';
import BorrowingPolicy from '#modules/borrow/borrowing.policy.js';

/**
 * Borrowing books (§14.3), mounted under `API_PREFIX`. `repository` holds the loans,
 * `fineRepository` the fines (read here to block borrowing) and `reservationRepository` the
 * reservations (collected by borrowing). The `reservation` module uses all three, so the
 * dependency goes one way: reservation → borrow.
 */
export default class BorrowModule {
  path = BORROW_PATH;

  /**
   * @param {{
   *   userModule: import('#modules/user/user.module.js').default,
   *   bookModule: import('#modules/book/book.module.js').default,
   *   database?: import('#database/index.js').Database,
   * }} deps
   */
  constructor({ userModule, bookModule, database = sharedDatabase }) {
    this.repository = new LoanRepository();
    this.fineRepository = new FineRepository();
    this.reservationRepository = new ReservationRepository();
    this.borrowPolicy = new BorrowingPolicy();
    this.service = new BorrowService({
      loanRepository: this.repository,
      fineRepository: this.fineRepository,
      reservationRepository: this.reservationRepository,
      userRepository: userModule.repository,
      bookRepository: bookModule.repository,
      borrowPolicy: this.borrowPolicy,
      database,
    });
    this.controller = new BorrowController({ borrowService: this.service });
    this.router = createBorrowRouter(this.controller);
    this.docs = borrowDocs;
  }
}
