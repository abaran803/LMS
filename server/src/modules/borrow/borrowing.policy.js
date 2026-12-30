import ApiError from '#common/utils/ApiError.js';
import { BORROW_MESSAGES, LOAN_RULES } from '#modules/borrow/borrow.constants.js';

export default class BorrowingPolicy {
  assertCanTakeIt({ openLoans, bookId, currentTime, hasUnpaidFines, reservations }) {
    this.#assertNotBorrowedAlready({ openLoans, bookId });
    this.#assertNotOverdueLoans({ openLoans, currentTime });
    this.#assertNoUnpaidLoans({ hasUnpaidFines });
    this.#assertNoMaxLimitReached({ reservations, openLoans, bookId });
    return true;
  }

  #assertNotBorrowedAlready({ openLoans, bookId }) {
    if (openLoans.some((loan) => loan.bookId === bookId)) {
      throw ApiError.conflict(BORROW_MESSAGES.ALREADY_BORROWED);
    }
  }

  #assertNotOverdueLoans({ openLoans, currentTime }) {
    if (openLoans.some((loan) => loan.dueAt <= currentTime)) {
      throw ApiError.conflict(BORROW_MESSAGES.OVERDUE_LOANS);
    }
  }

  #assertNoUnpaidLoans({ hasUnpaidFines }) {
    if (hasUnpaidFines) {
      throw ApiError.conflict(BORROW_MESSAGES.UNPAID_FINES);
    }
  }

  #assertNoMaxLimitReached({ reservations, openLoans, bookId }) {
    const reservation = reservations.find((r) => r.bookId === bookId);
    // A collected reservation becomes the loan, so it isn't counted twice.
    const held = openLoans.length + reservations.length - (reservation ? 1 : 0);
    if (held >= LOAN_RULES.MAX_OPEN_LOANS) {
      throw ApiError.conflict(BORROW_MESSAGES.LOAN_LIMIT_REACHED);
    }
  }
}
